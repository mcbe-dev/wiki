package main

import (
	"bytes"
	"compress/flate"
	"context"
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/rand"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	mrand "math/rand"
	"os"
	"strings"
	"sync"
	"time"

	"github.com/df-mc/go-nethernet"
	"github.com/df-mc/go-nethernet/endpoint"
	"github.com/google/uuid"
	"github.com/klauspost/compress/s2"
	"github.com/sandertv/gophertunnel/minecraft/protocol"
	"github.com/sandertv/gophertunnel/minecraft/protocol/login"
	"github.com/sandertv/gophertunnel/minecraft/protocol/packet"
)

// packetNames maps common Bedrock packet IDs for readable JSON output.
var packetNames = map[uint32]string{
	packet.IDLogin:                       "Login",
	packet.IDPlayStatus:                  "PlayStatus",
	packet.IDServerToClientHandshake:     "ServerToClientHandshake",
	packet.IDClientToServerHandshake:     "ClientToServerHandshake",
	packet.IDDisconnect:                  "Disconnect",
	packet.IDResourcePacksInfo:           "ResourcePacksInfo",
	packet.IDResourcePackStack:           "ResourcePackStack",
	packet.IDResourcePackClientResponse:  "ResourcePackClientResponse",
	packet.IDText:                        "Text",
	packet.IDSetTime:                     "SetTime",
	packet.IDStartGame:                   "StartGame",
	packet.IDAddPlayer:                   "AddPlayer",
	packet.IDAddActor:                    "AddActor",
	packet.IDRemoveActor:                 "RemoveActor",
	packet.IDMovePlayer:                  "MovePlayer",
	packet.IDUpdateAttributes:            "UpdateAttributes",
	packet.IDInventoryContent:            "InventoryContent",
	packet.IDInventorySlot:               "InventorySlot",
	packet.IDCraftingData:                "CraftingData",
	packet.IDLevelChunk:                  "LevelChunk",
	packet.IDSetCommandsEnabled:          "SetCommandsEnabled",
	packet.IDSetDifficulty:               "SetDifficulty",
	packet.IDChangeDimension:             "ChangeDimension",
	packet.IDSetPlayerGameType:           "SetPlayerGameType",
	packet.IDPlayerList:                  "PlayerList",
	packet.IDRequestChunkRadius:          "RequestChunkRadius",
	packet.IDChunkRadiusUpdated:          "ChunkRadiusUpdated",
	packet.IDGameRulesChanged:            "GameRulesChanged",
	packet.IDAvailableCommands:           "AvailableCommands",
	packet.IDCommandRequest:              "CommandRequest",
	packet.IDResourcePackDataInfo:        "ResourcePackDataInfo",
	packet.IDResourcePackChunkData:       "ResourcePackChunkData",
	packet.IDResourcePackChunkRequest:    "ResourcePackChunkRequest",
	packet.IDPlayerSkin:                  "PlayerSkin",
	packet.IDBookEdit:                    "BookEdit",
	packet.IDSetLocalPlayerAsInitialised: "SetLocalPlayerAsInitialised",
	packet.IDNetworkChunkPublisherUpdate: "NetworkChunkPublisherUpdate",
	packet.IDBiomeDefinitionList:         "BiomeDefinitionList",
	packet.IDAvailableActorIdentifiers:   "AvailableActorIdentifiers",
	packet.IDUpdateAbilities:             "UpdateAbilities",
	packet.IDUpdateAdventureSettings:     "UpdateAdventureSettings",
	packet.IDNetworkSettings:             "NetworkSettings",
	packet.IDRequestNetworkSettings:      "RequestNetworkSettings",
	packet.IDCreativeContent:             "CreativeContent",
	packet.IDPacketViolationWarning:      "PacketViolationWarning",
	packet.IDSubChunk:                    "SubChunk",
	packet.IDSubChunkRequest:             "SubChunkRequest",
	packet.IDItemRegistry:                "ItemRegistry",
	packet.IDCameraPresets:               "CameraPresets",
	packet.IDTrimData:                    "TrimData",
	packet.IDSyncActorProperty:           "SyncActorProperty",
	packet.IDUpdateClientInputLocks:      "UpdateClientInputLocks",
	packet.IDClientCacheStatus:           "ClientCacheStatus",
	packet.IDSetActorData:                "SetActorData",
	packet.IDPlayerFog:                   "PlayerFog",
	packet.IDCorrectPlayerMovePrediction: "CorrectPlayerMovePrediction",
	packet.IDSetHealth:                   "SetHealth",
	packet.IDSetSpawnPosition:            "SetSpawnPosition",
	packet.IDPlayerAuthInput:             "PlayerAuthInput",
	packet.IDUpdateSubChunkBlocks:        "UpdateSubChunkBlocks",
	packet.IDCurrentStructureFeature:     "CurrentStructureFeature",
	packet.IDJigsawStructureData:         "JigsawStructureData",
	packet.IDCameraAimAssistPresets:      "CameraAimAssistPresets",
	packet.IDVoxelShapes:                 "VoxelShapes",
	packet.IDSyncWorldClocks:             "SyncWorldClocks",
	packet.IDDimensionData:               "DimensionData",
	packet.IDFeatureRegistry:             "FeatureRegistry",
	packet.IDUnlockedRecipes:             "UnlockedRecipes",
	packet.IDCameraAimAssist:             "CameraAimAssist",
	packet.IDServerBoundLoadingScreen:    "ServerBoundLoadingScreen",
	packet.IDUpdateClientOptions:         "UpdateClientOptions",
}

func pktName(id uint32) string {
	if n, ok := packetNames[id]; ok {
		return n
	}
	return fmt.Sprintf("Packet_%d", id)
}

// ---------- NetherNet Bedrock Framing & Compression ----------

type rawPacket struct {
	id      uint32
	payload []byte // includes packet header
	body    []byte // after packet header
}

type rawBatchInfo struct {
	compByte byte
	wireLen  int
	rawLen   int
	packets  []rawPacket
}

type bedrockSession struct {
	conn             *nethernet.Conn
	key              *ecdsa.PrivateKey
	compressionOn    bool
	compressionAlg   uint16 // 0=zlib/flate, 1=snappy, 0xffff=none
	compressionThres uint16
	wireBytesOut     int64
	wireBytesIn      int64
	rawBytesOut      int64
	rawBytesIn       int64
	batchesIn        int
	batchesOut       int
	batchHeader      []byte
}

func (s *bedrockSession) sendPackets(pkts ...packet.Packet) (wireBytes int, rawBytes int, err error) {
	var batch bytes.Buffer
	var lbuf [5]byte
	for _, pk := range pkts {
		var pbuf bytes.Buffer
		hdr := packet.Header{PacketID: pk.ID()}
		if err := hdr.Write(&pbuf); err != nil {
			return 0, 0, err
		}
		w := protocol.NewWriter(&pbuf, 0)
		pk.Marshal(w)
		pb := pbuf.Bytes()
		n := putVaruint32(&lbuf, uint32(len(pb)))
		batch.Write(lbuf[:n])
		batch.Write(pb)
	}
	raw := batch.Bytes()
	rawBytes = len(raw)
	s.rawBytesOut += int64(rawBytes)

	var body []byte
	if !s.compressionOn {
		body = raw
	} else if s.compressionThres == 0 || len(raw) < int(s.compressionThres) {
		body = make([]byte, 1+len(raw))
		body[0] = 0xff
		copy(body[1:], raw)
	} else if s.compressionAlg == packet.CompressionAlgorithmSnappy {
		comp := s2.EncodeSnappy(nil, raw)
		body = make([]byte, 1+len(comp))
		body[0] = 0x01
		copy(body[1:], comp)
	} else {
		var cb bytes.Buffer
		fw, _ := flate.NewWriter(&cb, 6)
		_, _ = fw.Write(raw)
		_ = fw.Close()
		comp := cb.Bytes()
		body = make([]byte, 1+len(comp))
		body[0] = 0x00
		copy(body[1:], comp)
	}

	var full []byte
	if len(s.batchHeader) > 0 {
		full = make([]byte, len(s.batchHeader)+len(body))
		copy(full, s.batchHeader)
		copy(full[len(s.batchHeader):], body)
	} else {
		full = body
	}
	wireBytes = len(full)
	s.wireBytesOut += int64(wireBytes)
	s.batchesOut++
	_, err = s.conn.Write(full)
	return wireBytes, rawBytes, err
}

func (s *bedrockSession) readBatch(timeout time.Duration) (rawBatchInfo, error) {
	var info rawBatchInfo
	type readRes struct {
		data []byte
		err  error
	}
	ch := make(chan readRes, 1)
	go func() {
		d, err := s.conn.ReadPacket()
		ch <- readRes{d, err}
	}()
	var data []byte
	select {
	case rr := <-ch:
		if rr.err != nil {
			return info, rr.err
		}
		data = rr.data
	case <-time.After(timeout):
		return info, fmt.Errorf("readBatch timeout after %v", timeout)
	}

	if len(data) == 0 {
		return info, errors.New("empty batch")
	}
	info.wireLen = len(data)
	s.wireBytesIn += int64(len(data))
	s.batchesIn++

	if len(s.batchHeader) > 0 {
		if len(data) < len(s.batchHeader) || !bytes.Equal(data[:len(s.batchHeader)], s.batchHeader) {
			return info, fmt.Errorf("unexpected batch header: %x", data[:min(8, len(data))])
		}
		data = data[len(s.batchHeader):]
	}

	var raw []byte
	if !s.compressionOn {
		info.compByte = 0xfe // pre-compression
		raw = data
	} else {
		if len(data) == 0 {
			return info, errors.New("empty compressed batch")
		}
		info.compByte = data[0]
		switch data[0] {
		case 0xff:
			raw = data[1:]
		case 0x00:
			fr := flate.NewReader(bytes.NewReader(data[1:]))
			var err error
			raw, err = io.ReadAll(io.LimitReader(fr, 64*1024*1024))
			_ = fr.Close()
			if err != nil {
				return info, fmt.Errorf("flate decompress: %w", err)
			}
		case 0x01:
			var err error
			raw, err = s2.Decode(nil, data[1:])
			if err != nil {
				return info, fmt.Errorf("snappy decompress: %w", err)
			}
		default:
			return info, fmt.Errorf("unknown compression byte 0x%02x (wireLen=%d hex=%x)", data[0], info.wireLen, data[:min(16, len(data))])
		}
	}
	info.rawLen = len(raw)
	s.rawBytesIn += int64(len(raw))

	for len(raw) > 0 {
		var plen uint32
		n, err := getVaruint32(raw, &plen)
		if err != nil {
			return info, fmt.Errorf("read packet len: %w", err)
		}
		raw = raw[n:]
		if int(plen) > len(raw) {
			return info, fmt.Errorf("packet len %d > remaining %d", plen, len(raw))
		}
		pb := raw[:plen]
		raw = raw[plen:]
		r := bytes.NewReader(pb)
		var hdr packet.Header
		if err := hdr.Read(r); err != nil {
			return info, fmt.Errorf("read packet header: %w", err)
		}
		body := pb[len(pb)-r.Len():]
		info.packets = append(info.packets, rawPacket{
			id:      hdr.PacketID,
			payload: pb,
			body:    body,
		})
	}
	return info, nil
}

// Note: use a single dedicated reader goroutine so timeouts never leak goroutines!
type asyncSessionReader struct {
	ch     chan readBatchMsg
	stopCh chan struct{}
	once   sync.Once
}

type readBatchMsg struct {
	data []byte
	err  error
}

func startAsyncReader(conn *nethernet.Conn) *asyncSessionReader {
	r := &asyncSessionReader{
		ch:     make(chan readBatchMsg, 2048),
		stopCh: make(chan struct{}),
	}
	go func() {
		for {
			d, err := conn.ReadPacket()
			if err != nil {
				select {
				case r.ch <- readBatchMsg{err: err}:
				case <-r.stopCh:
				}
				return
			}
			// Copy since ReadPacket may reuse internal buffer
			cp := append([]byte(nil), d...)
			select {
			case r.ch <- readBatchMsg{data: cp}:
			case <-r.stopCh:
				return
			}
		}
	}()
	return r
}

func (r *asyncSessionReader) stop() {
	r.once.Do(func() { close(r.stopCh) })
}

func (s *bedrockSession) readBatchFrom(ar *asyncSessionReader, timeout time.Duration) (rawBatchInfo, error) {
	var info rawBatchInfo
	var data []byte
	select {
	case msg := <-ar.ch:
		if msg.err != nil {
			return info, msg.err
		}
		data = msg.data
	case <-time.After(timeout):
		return info, fmt.Errorf("readBatch timeout after %v", timeout)
	}
	if len(data) == 0 {
		return info, errors.New("empty batch")
	}
	info.wireLen = len(data)
	s.wireBytesIn += int64(len(data))
	s.batchesIn++

	if len(s.batchHeader) > 0 {
		if len(data) < len(s.batchHeader) || !bytes.Equal(data[:len(s.batchHeader)], s.batchHeader) {
			return info, fmt.Errorf("unexpected batch header: %x", data[:min(8, len(data))])
		}
		data = data[len(s.batchHeader):]
	}

	var raw []byte
	if !s.compressionOn {
		info.compByte = 0xfe
		raw = data
	} else {
		if len(data) == 0 {
			return info, errors.New("empty compressed batch")
		}
		info.compByte = data[0]
		switch data[0] {
		case 0xff:
			raw = data[1:]
		case 0x00:
			fr := flate.NewReader(bytes.NewReader(data[1:]))
			var err error
			raw, err = io.ReadAll(io.LimitReader(fr, 64*1024*1024))
			_ = fr.Close()
			if err != nil {
				return info, fmt.Errorf("flate decompress: %w", err)
			}
		case 0x01:
			var err error
			raw, err = s2.Decode(nil, data[1:])
			if err != nil {
				return info, fmt.Errorf("snappy decompress: %w", err)
			}
		default:
			return info, fmt.Errorf("unknown compression byte 0x%02x (wireLen=%d hex=%x)", data[0], info.wireLen, data[:min(16, len(data))])
		}
	}
	info.rawLen = len(raw)
	s.rawBytesIn += int64(len(raw))

	for len(raw) > 0 {
		var plen uint32
		n, err := getVaruint32(raw, &plen)
		if err != nil {
			return info, fmt.Errorf("read packet len: %w", err)
		}
		raw = raw[n:]
		if int(plen) > len(raw) {
			return info, fmt.Errorf("packet len %d > remaining %d", plen, len(raw))
		}
		pb := raw[:plen]
		raw = raw[plen:]
		r := bytes.NewReader(pb)
		var hdr packet.Header
		if err := hdr.Read(r); err != nil {
			return info, fmt.Errorf("read packet header: %w", err)
		}
		body := pb[len(pb)-r.Len():]
		info.packets = append(info.packets, rawPacket{
			id:      hdr.PacketID,
			payload: pb,
			body:    body,
		})
	}
	return info, nil
}

func putVaruint32(b *[5]byte, x uint32) int {
	i := 0
	for x >= 0x80 {
		b[i] = byte(x) | 0x80
		i++
		x >>= 7
	}
	b[i] = byte(x)
	return i + 1
}

func getVaruint32(data []byte, out *uint32) (int, error) {
	var v uint32
	for i := 0; i < 5; i++ {
		if i >= len(data) {
			return 0, io.ErrUnexpectedEOF
		}
		b := data[i]
		v |= uint32(b&0x7f) << (7 * i)
		if b&0x80 == 0 {
			*out = v
			return i + 1, nil
		}
	}
	return 0, errors.New("varuint32 overflow")
}

// ---------- Login Request Builder (via gophertunnel login.EncodeOffline) ----------

func buildLoginRequest(key *ecdsa.PrivateKey, addr, username, version string, legacy bool) []byte {
	pfBytes := make([]byte, 8)
	_, _ = rand.Read(pfBytes)
	pfID := hex.EncodeToString(pfBytes)
	idData := login.IdentityData{
		Identity:    uuid.New().String(),
		DisplayName: username,
	}
	skinPatch := `{"geometry":{"default":"geometry.humanoid.custom"}}`
	skinGeom := `{"format_version":"1.12.0","minecraft:geometry":[{"description":{"identifier":"geometry.humanoid.custom","texture_width":64,"texture_height":32}}]}`
	cd := login.ClientData{
		ServerAddress:                    addr,
		ThirdPartyName:                   username,
		DeviceOS:                         protocol.DeviceAndroid,
		DefaultInputMode:                 packet.InputModeTouch,
		CurrentInputMode:                 packet.InputModeTouch,
		GameVersion:                      version,
		ClientRandomID:                   mrand.Int63(),
		DeviceID:                         login.DeviceID(strings.ReplaceAll(uuid.New().String(), "-", "")),
		LanguageCode:                     "en_GB",
		PlayFabID:                        pfID,
		AnimatedImageData:                []login.SkinAnimation{},
		PersonaPieces:                    []login.PersonaPiece{},
		PieceTintColours:                 []login.PersonaPieceTintColour{},
		SelfSignedID:                     uuid.New().String(),
		SkinID:                           uuid.New().String(),
		SkinData:                         base64.StdEncoding.EncodeToString(bytes.Repeat([]byte{0, 0, 0, 255}, 32*64)),
		SkinImageHeight:                  32,
		SkinImageWidth:                   64,
		SkinResourcePatch:                base64.StdEncoding.EncodeToString([]byte(skinPatch)),
		SkinGeometry:                     base64.StdEncoding.EncodeToString([]byte(skinGeom)),
		SkinGeometryVersion:              base64.StdEncoding.EncodeToString([]byte("0.0.0")),
		CompatibleWithClientSideChunkGen: true,
		MaxViewDistance:                  32,
		MemoryTier:                       4,
		ArmSize:                          "wide",
		SkinColour:                       "#0",
	}
	return login.EncodeOffline(idData, cd, key, legacy)
}

// ---------- Measurement Result Structs ----------

type PacketRecord struct {
	Seq          int     `json:"seq"`
	Dir          string  `json:"dir"`
	ElapsedMs    float64 `json:"elapsed_ms"`
	ID           uint32  `json:"id"`
	Name         string  `json:"name"`
	UncompBytes  int     `json:"uncomp_bytes"`
	BatchWireLen int     `json:"batch_wire_bytes"`
	BatchRawLen  int     `json:"batch_raw_bytes"`
	BatchCompAlg string  `json:"batch_comp_alg"`
	BatchSize    int     `json:"batch_packet_count"`
	Note         string  `json:"note,omitempty"`
}

type PackInfoRecord struct {
	UUID        string `json:"uuid"`
	Version     string `json:"version"`
	Size        uint64 `json:"size"`
	DownloadURL string `json:"download_url"`
	HasScripts  bool   `json:"has_scripts"`
	AddonPack   bool   `json:"addon_pack"`
}

type PackTransferRecord struct {
	UUID            string  `json:"uuid"`
	DataChunkSize   uint32  `json:"data_chunk_size"`
	ChunkCount      uint32  `json:"chunk_count"`
	TotalSize       uint64  `json:"total_size"`
	ChunksReceived  int     `json:"chunks_received"`
	BytesReceived   int64   `json:"bytes_received"`
	MinChunkBytes   int     `json:"min_chunk_bytes"`
	MaxChunkBytes   int     `json:"max_chunk_bytes"`
	FirstChunkBytes int     `json:"first_chunk_bytes"`
	LastChunkBytes  int     `json:"last_chunk_bytes"`
	TransferMs      float64 `json:"transfer_ms"`
	RateMBps        float64 `json:"rate_mb_per_s"`
}

type JoinResult struct {
	ClientName           string               `json:"client_name"`
	OK                   bool                 `json:"ok"`
	Error                string               `json:"error,omitempty"`
	Disconnected         bool                 `json:"disconnected,omitempty"`
	DisconnectReason     int32                `json:"disconnect_reason,omitempty"`
	DisconnectMsg        string               `json:"disconnect_msg,omitempty"`
	DisconnectFiltered   string               `json:"disconnect_filtered,omitempty"`
	ProtocolUsed         int32                `json:"protocol_used"`
	Transport            string               `json:"transport"`
	DialMs               float64              `json:"dial_ms"`
	NetherNetLatencyMs   float64              `json:"nethernet_latency_ms"`
	CompAlgorithm        string               `json:"compression_algorithm"`
	CompThreshold        uint16               `json:"compression_threshold"`
	SCTPRecoveryProfile  uint8                `json:"sctp_recovery_profile"`
	ClientThrottle       bool                 `json:"client_throttle"`
	ClientThrottleThres  uint8                `json:"client_throttle_threshold"`
	ClientThrottleScalar float32              `json:"client_throttle_scalar"`
	TexturePackRequired  bool                 `json:"texturepack_required"`
	PacksInfo            []PackInfoRecord     `json:"packs_info,omitempty"`
	PackTransfers        []PackTransferRecord `json:"pack_transfers,omitempty"`
	StartGameRawBytes    int                  `json:"start_game_raw_bytes"`
	StartGameWireBytes   int                  `json:"start_game_wire_bytes"`
	StartGameBatchRaw    int                  `json:"start_game_batch_raw_bytes"`
	StartGameBatchAlg    string               `json:"start_game_batch_alg,omitempty"`
	StartGameElapsedMs   float64              `json:"start_game_elapsed_ms"`
	StartGameDecodeErr   string               `json:"start_game_decode_err,omitempty"`
	CustomBlockCount          int                  `json:"custom_block_count"`
	UseBlockNetworkIDHashes   bool                 `json:"use_block_network_id_hashes"`
	ServerBlockStateChecksum  uint64               `json:"server_block_state_checksum"`
	ClientSideChunkGen        bool                 `json:"client_side_chunk_gen"`
	ChunkRadiusUpdated        int32                `json:"chunk_radius_updated"`
	LevelChunkCount      int                  `json:"level_chunk_count"`
	LevelChunkRawBytes   int64                `json:"level_chunk_raw_bytes"`
	SubChunkCount        int                  `json:"sub_chunk_count"`
	SubChunkRawBytes     int64                `json:"sub_chunk_raw_bytes"`
	PubUpdateCount       int                  `json:"publisher_update_count"`
	LastPubRadiusBlocks  uint32               `json:"last_publisher_radius_blocks"`
	TimeToNetSettingsMs  float64              `json:"time_to_net_settings_ms"`
	TimeToLoginSuccessMs float64              `json:"time_to_login_success_ms"`
	TimeToPacksInfoMs    float64              `json:"time_to_packs_info_ms"`
	TimeToStartGameMs    float64              `json:"time_to_start_game_ms"`
	TimeToFirstChunkMs   float64              `json:"time_to_first_chunk_ms"`
	TimeToSpawnMs        float64              `json:"time_to_spawn_ms"`
	TimeToPostSpawnMs    float64              `json:"time_to_post_spawn_ms"`
	TotalPacketsIn       int                  `json:"total_packets_in"`
	TotalPacketsOut      int                  `json:"total_packets_out"`
	TotalBatchesIn       int                  `json:"total_batches_in"`
	TotalBatchesOut      int                  `json:"total_batches_out"`
	CompBatchesZlib      int                  `json:"comp_batches_zlib"`
	CompBatchesSnappy    int                  `json:"comp_batches_snappy"`
	CompBatchesNone      int                  `json:"comp_batches_none"`
	CompBatchesPre       int                  `json:"comp_batches_pre"`
	WireBytesIn          int64                `json:"wire_bytes_in"`
	WireBytesOut         int64                `json:"wire_bytes_out"`
	RawBytesIn           int64                `json:"raw_bytes_in"`
	RawBytesOut          int64                `json:"raw_bytes_out"`
	BurstTestSent        int                  `json:"burst_test_sent,omitempty"`
	BurstTestPktName     string               `json:"burst_test_pkt_name,omitempty"`
	Violations           []string             `json:"violations,omitempty"`
	PacketCounts         map[string]int       `json:"packet_counts,omitempty"`
	Timeline             []PacketRecord       `json:"timeline,omitempty"`
}

func compAlgName(b byte) string {
	switch b {
	case 0x00:
		return "zlib"
	case 0x01:
		return "snappy"
	case 0xff:
		return "none"
	case 0xfe:
		return "pre_comp"
	default:
		return fmt.Sprintf("0x%02x", b)
	}
}

type runOpts struct {
	addr            string
	username        string
	proto           int32
	version         string
	legacyLogin     bool
	packMode        string // accept | refuse | all
	reqRadius       int32
	postSpawnWaitMs int
	recordTimeline  bool
	timeout         time.Duration
	burstPkt        string
	burstCount      int
	burstWaitMs     int
}

func runSingleJoin(opts runOpts) JoinResult {
	res := JoinResult{
		ClientName:   opts.username,
		ProtocolUsed: opts.proto,
		Transport:    "nethernet",
		PacketCounts: make(map[string]int),
	}
	t0 := time.Now()
	el := func() float64 { return float64(time.Since(t0).Microseconds()) / 1000.0 }

	key, err := ecdsa.GenerateKey(elliptic.P384(), rand.Reader)
	if err != nil {
		res.Error = fmt.Sprintf("gen key: %v", err)
		return res
	}
	ident, err := nethernet.SelfSignedIdentity(key, "https://authorization.franchise.minecraft-services.net/")
	if err != nil {
		res.Error = fmt.Sprintf("self-signed identity: %v", err)
		return res
	}

	dialCtx, dialCancel := context.WithTimeout(context.Background(), opts.timeout)
	defer dialCancel()
	sig := endpoint.NewClient()
	dialer := nethernet.Dialer{
		Identity:                ident,
		AllowIdentitylessServer: true,
	}
	conn, err := dialer.DialContext(dialCtx, opts.addr, sig)
	res.DialMs = el()
	if err != nil {
		res.Error = fmt.Sprintf("nethernet dial: %v", err)
		return res
	}
	defer conn.Abort()
	ar := startAsyncReader(conn)
	defer ar.stop()

	sess := &bedrockSession{
		conn:        conn,
		key:         key,
		batchHeader: conn.BatchHeader(),
	}

	seq := 0
	recOut := func(id uint32, wlen, rlen int, note string) {
		seq++
		res.TotalPacketsOut++
		if opts.recordTimeline {
			alg := "pre_comp"
			if sess.compressionOn {
				if sess.compressionThres == 0 || rlen < int(sess.compressionThres) {
					alg = "none"
				} else if sess.compressionAlg == 1 {
					alg = "snappy"
				} else {
					alg = "zlib"
				}
			}
			res.Timeline = append(res.Timeline, PacketRecord{
				Seq: seq, Dir: "C->S", ElapsedMs: el(), ID: id, Name: pktName(id),
				UncompBytes: rlen, BatchWireLen: wlen, BatchRawLen: rlen, BatchCompAlg: alg, BatchSize: 1, Note: note,
			})
		}
	}

	decodePkt := func(pk packet.Packet, body []byte) (err error) {
		defer func() {
			if rec := recover(); rec != nil {
				err = fmt.Errorf("panic decoding %s: %v", pktName(pk.ID()), rec)
			}
		}()
		pr := protocol.NewReader(bytes.NewReader(body), 0, false)
		pk.Marshal(pr)
		return nil
	}

	// 1. Send RequestNetworkSettings
	rns := &packet.RequestNetworkSettings{ClientProtocol: opts.proto}
	if w, r, err := sess.sendPackets(rns); err != nil {
		res.Error = fmt.Sprintf("send RequestNetworkSettings: %v", err)
		return res
	} else {
		recOut(rns.ID(), w, r, fmt.Sprintf("proto=%d", opts.proto))
	}

	spawned := false
	spawnTime := time.Time{}
	packTransfers := make(map[string]*PackTransferRecord)
	packStartTimes := make(map[string]time.Time)
	packPending := 0

	finishStats := func() {
		res.WireBytesIn = sess.wireBytesIn
		res.WireBytesOut = sess.wireBytesOut
		res.RawBytesIn = sess.rawBytesIn
		res.RawBytesOut = sess.rawBytesOut
		res.TotalBatchesIn = sess.batchesIn
		res.TotalBatchesOut = sess.batchesOut
		res.NetherNetLatencyMs = float64(conn.Latency().Microseconds()) / 1000.0
		for _, pt := range packTransfers {
			if pt.TransferMs > 0 {
				pt.RateMBps = (float64(pt.BytesReceived) / (1024 * 1024)) / (pt.TransferMs / 1000.0)
			}
			res.PackTransfers = append(res.PackTransfers, *pt)
		}
	}

	maxDeadline := time.Now().Add(opts.timeout)

	for {
		waitDur := time.Until(maxDeadline)
		if waitDur <= 0 {
			break
		}
		bi, err := sess.readBatchFrom(ar, waitDur)
		if err != nil {
			if spawned {
				break
			}
			res.Error = fmt.Sprintf("readBatch: %v", err)
			finishStats()
			return res
		}
		switch bi.compByte {
		case 0x00:
			res.CompBatchesZlib++
		case 0x01:
			res.CompBatchesSnappy++
		case 0xff:
			res.CompBatchesNone++
		case 0xfe:
			res.CompBatchesPre++
		}
		algStr := compAlgName(bi.compByte)
		for _, rp := range bi.packets {
			seq++
			res.TotalPacketsIn++
			pn := pktName(rp.id)
			res.PacketCounts[pn]++
			nowMs := el()
			note := ""

			switch rp.id {
			case packet.IDNetworkSettings:
				var pk packet.NetworkSettings
				if err := decodePkt(&pk, rp.body); err != nil {
					note = err.Error()
				} else {
					sess.compressionOn = true
					sess.compressionAlg = pk.CompressionAlgorithm
					sess.compressionThres = pk.CompressionThreshold
					res.CompThreshold = pk.CompressionThreshold
					if pk.CompressionAlgorithm == 1 {
						res.CompAlgorithm = "snappy"
					} else if pk.CompressionAlgorithm == 0 {
						res.CompAlgorithm = "zlib"
					} else {
						res.CompAlgorithm = fmt.Sprintf("%d", pk.CompressionAlgorithm)
					}
					res.SCTPRecoveryProfile = pk.SCTPRecoveryProfile
					res.ClientThrottle = pk.ClientThrottle
					res.ClientThrottleThres = pk.ClientThrottleThreshold
					res.ClientThrottleScalar = pk.ClientThrottleScalar
					res.TimeToNetSettingsMs = nowMs
					note = fmt.Sprintf("alg=%s thres=%d sctp=%d throttle=%v(%d,%.2f)", res.CompAlgorithm, pk.CompressionThreshold, pk.SCTPRecoveryProfile, pk.ClientThrottle, pk.ClientThrottleThreshold, pk.ClientThrottleScalar)
					if opts.recordTimeline {
						res.Timeline = append(res.Timeline, PacketRecord{
							Seq: seq, Dir: "S->C", ElapsedMs: nowMs, ID: rp.id, Name: pn,
							UncompBytes: len(rp.payload), BatchWireLen: bi.wireLen, BatchRawLen: bi.rawLen,
							BatchCompAlg: algStr, BatchSize: len(bi.packets), Note: note,
						})
					}
					reqBytes := buildLoginRequest(key, opts.addr, opts.username, opts.version, opts.legacyLogin)
					loginPk := &packet.Login{ClientProtocol: opts.proto, ConnectionRequest: reqBytes}
					if w, r, err := sess.sendPackets(loginPk); err != nil {
						res.Error = fmt.Sprintf("send Login: %v", err)
						finishStats()
						return res
					} else {
						recOut(loginPk.ID(), w, r, fmt.Sprintf("legacy=%v", opts.legacyLogin))
					}
					continue
				}

			case packet.IDServerToClientHandshake:
				note = "handshake_ack (transport=nethernet, app_enc_disabled=true)"
				if opts.recordTimeline {
					res.Timeline = append(res.Timeline, PacketRecord{
						Seq: seq, Dir: "S->C", ElapsedMs: nowMs, ID: rp.id, Name: pn,
						UncompBytes: len(rp.payload), BatchWireLen: bi.wireLen, BatchRawLen: bi.rawLen,
						BatchCompAlg: algStr, BatchSize: len(bi.packets), Note: note,
					})
				}
				c2s := &packet.ClientToServerHandshake{}
				if w, r, err := sess.sendPackets(c2s); err != nil {
					res.Error = fmt.Sprintf("send C2S handshake: %v", err)
					finishStats()
					return res
				} else {
					recOut(c2s.ID(), w, r, "")
				}
				continue

			case packet.IDDisconnect:
				var pk packet.Disconnect
				_ = decodePkt(&pk, rp.body)
				res.Disconnected = true
				res.DisconnectReason = pk.Reason
				res.DisconnectMsg = pk.Message
				res.DisconnectFiltered = pk.FilteredMessage
				note = fmt.Sprintf("reason=%d msg=%q", pk.Reason, pk.Message)
				if opts.recordTimeline {
					res.Timeline = append(res.Timeline, PacketRecord{
						Seq: seq, Dir: "S->C", ElapsedMs: nowMs, ID: rp.id, Name: pn,
						UncompBytes: len(rp.payload), BatchWireLen: bi.wireLen, BatchRawLen: bi.rawLen,
						BatchCompAlg: algStr, BatchSize: len(bi.packets), Note: note,
					})
				}
				if spawned || opts.packMode == "refuse" {
					res.OK = true
				}
				finishStats()
				return res

			case packet.IDPlayStatus:
				var pk packet.PlayStatus
				if err := decodePkt(&pk, rp.body); err == nil {
					note = fmt.Sprintf("status=%d", pk.Status)
					if pk.Status == packet.PlayStatusLoginSuccess {
						res.TimeToLoginSuccessMs = nowMs
					} else if pk.Status == packet.PlayStatusPlayerSpawn {
						res.TimeToSpawnMs = nowMs
						spawned = true
						spawnTime = time.Now()
						initPk := &packet.SetLocalPlayerAsInitialised{EntityRuntimeID: 1}
						if w, r, err := sess.sendPackets(initPk); err == nil {
							recOut(initPk.ID(), w, r, "")
						}
						if opts.burstPkt != "" && opts.burstCount > 0 {
							sent := sendBurst(sess, opts.burstPkt, opts.burstCount)
							res.BurstTestSent = sent
							res.BurstTestPktName = opts.burstPkt
							maxDeadline = time.Now().Add(time.Duration(opts.burstWaitMs) * time.Millisecond)
						} else {
							maxDeadline = time.Now().Add(time.Duration(opts.postSpawnWaitMs) * time.Millisecond)
						}
					} else if pk.Status == packet.PlayStatusLoginFailedClient || pk.Status == packet.PlayStatusLoginFailedServer {
						res.Error = fmt.Sprintf("PlayStatus login failed: %d", pk.Status)
						finishStats()
						return res
					}
				}

			case packet.IDResourcePacksInfo:
				var pk packet.ResourcePacksInfo
				if err := decodePkt(&pk, rp.body); err != nil {
					note = err.Error()
				} else {
					res.TimeToPacksInfoMs = nowMs
					res.TexturePackRequired = pk.TexturePackRequired
					var toDL []string
					for _, tp := range pk.TexturePacks {
						res.PacksInfo = append(res.PacksInfo, PackInfoRecord{
							UUID: tp.UUID.String(), Version: tp.Version, Size: tp.Size,
							DownloadURL: tp.DownloadURL, HasScripts: tp.HasScripts, AddonPack: tp.AddonPack,
						})
						if opts.packMode == "accept" && tp.DownloadURL == "" {
							toDL = append(toDL, fmt.Sprintf("%s_%s", tp.UUID.String(), tp.Version))
						}
					}
					note = fmt.Sprintf("req=%v packs=%d", pk.TexturePackRequired, len(pk.TexturePacks))
					if opts.recordTimeline {
						res.Timeline = append(res.Timeline, PacketRecord{
							Seq: seq, Dir: "S->C", ElapsedMs: nowMs, ID: rp.id, Name: pn,
							UncompBytes: len(rp.payload), BatchWireLen: bi.wireLen, BatchRawLen: bi.rawLen,
							BatchCompAlg: algStr, BatchSize: len(bi.packets), Note: note,
						})
					}
					var resp *packet.ResourcePackClientResponse
					if opts.packMode == "refuse" {
						resp = &packet.ResourcePackClientResponse{Response: packet.PackResponseRefused}
					} else if len(toDL) > 0 {
						packPending = len(toDL)
						resp = &packet.ResourcePackClientResponse{
							Response:        packet.PackResponseSendPacks,
							PacksToDownload: toDL,
						}
					} else {
						resp = &packet.ResourcePackClientResponse{Response: packet.PackResponseAllPacksDownloaded}
					}
					if w, r, err := sess.sendPackets(resp); err == nil {
						recOut(resp.ID(), w, r, fmt.Sprintf("resp=%d count=%d", resp.Response, len(resp.PacksToDownload)))
					}
					continue
				}

			case packet.IDResourcePackDataInfo:
				var pk packet.ResourcePackDataInfo
				if err := decodePkt(&pk, rp.body); err == nil {
					note = fmt.Sprintf("uuid=%s chunkSize=%d count=%d total=%d", pk.UUID, pk.DataChunkSize, pk.ChunkCount, pk.Size)
					packTransfers[pk.UUID] = &PackTransferRecord{
						UUID:          pk.UUID,
						DataChunkSize: pk.DataChunkSize,
						ChunkCount:    pk.ChunkCount,
						TotalSize:     pk.Size,
						MinChunkBytes: -1,
					}
					packStartTimes[pk.UUID] = time.Now()
					req := &packet.ResourcePackChunkRequest{UUID: pk.UUID, ChunkIndex: 0}
					if w, r, err := sess.sendPackets(req); err == nil {
						recOut(req.ID(), w, r, "idx=0")
					}
				}

			case packet.IDResourcePackChunkData:
				var pk packet.ResourcePackChunkData
				if err := decodePkt(&pk, rp.body); err == nil {
					n := len(pk.Data)
					note = fmt.Sprintf("uuid=%s idx=%d off=%d len=%d", pk.UUID, pk.ChunkIndex, pk.DataOffset, n)
					if pt, ok := packTransfers[pk.UUID]; ok {
						pt.ChunksReceived++
						pt.BytesReceived += int64(n)
						if pt.ChunksReceived == 1 {
							pt.FirstChunkBytes = n
						}
						pt.LastChunkBytes = n
						if pt.MinChunkBytes < 0 || n < pt.MinChunkBytes {
							pt.MinChunkBytes = n
						}
						if n > pt.MaxChunkBytes {
							pt.MaxChunkBytes = n
						}
						if uint32(pt.ChunksReceived) < pt.ChunkCount {
							req := &packet.ResourcePackChunkRequest{UUID: pk.UUID, ChunkIndex: int32(pt.ChunksReceived)}
							_, _, _ = sess.sendPackets(req)
						} else {
							pt.TransferMs = float64(time.Since(packStartTimes[pk.UUID]).Microseconds()) / 1000.0
							packPending--
							if packPending <= 0 {
								resp := &packet.ResourcePackClientResponse{Response: packet.PackResponseAllPacksDownloaded}
								if w, r, err := sess.sendPackets(resp); err == nil {
									recOut(resp.ID(), w, r, "all_downloaded")
								}
							}
						}
					}
				}

			case packet.IDResourcePackStack:
				var pk packet.ResourcePackStack
				if err := decodePkt(&pk, rp.body); err == nil {
					note = fmt.Sprintf("req=%v tex=%d base=%s", pk.TexturePackRequired, len(pk.TexturePacks), pk.BaseGameVersion)
				}
				if opts.recordTimeline {
					res.Timeline = append(res.Timeline, PacketRecord{
						Seq: seq, Dir: "S->C", ElapsedMs: nowMs, ID: rp.id, Name: pn,
						UncompBytes: len(rp.payload), BatchWireLen: bi.wireLen, BatchRawLen: bi.rawLen,
						BatchCompAlg: algStr, BatchSize: len(bi.packets), Note: note,
					})
				}
				resp := &packet.ResourcePackClientResponse{Response: packet.PackResponseCompleted}
				if w, r, err := sess.sendPackets(resp); err == nil {
					recOut(resp.ID(), w, r, "completed")
				}
				continue

			case packet.IDStartGame:
				res.StartGameRawBytes = len(rp.payload)
				res.StartGameWireBytes = bi.wireLen
				res.StartGameBatchRaw = bi.rawLen
				res.StartGameBatchAlg = algStr
				res.StartGameElapsedMs = nowMs
				res.TimeToStartGameMs = nowMs
				var pk packet.StartGame
				if err := decodePkt(&pk, rp.body); err != nil {
					res.StartGameDecodeErr = err.Error()
					note = "decode_err: " + err.Error()
				} else {
					res.CustomBlockCount = len(pk.Blocks)
					res.UseBlockNetworkIDHashes = pk.UseBlockNetworkIDHashes
					res.ServerBlockStateChecksum = pk.ServerBlockStateChecksum
					res.ClientSideChunkGen = pk.ClientSideGeneration
					note = fmt.Sprintf("blocks=%d hashes=%v csgen=%v dim=%d gen=%d", len(pk.Blocks), pk.UseBlockNetworkIDHashes, pk.ClientSideGeneration, pk.Dimension, pk.Generator)
				}
				if opts.reqRadius > 0 {
					rcr := &packet.RequestChunkRadius{ChunkRadius: opts.reqRadius, MaxChunkRadius: uint8(opts.reqRadius)}
					if w, r, err := sess.sendPackets(rcr); err == nil {
						recOut(rcr.ID(), w, r, fmt.Sprintf("r=%d", opts.reqRadius))
					}
				}

			case packet.IDChunkRadiusUpdated:
				var pk packet.ChunkRadiusUpdated
				if err := decodePkt(&pk, rp.body); err == nil {
					res.ChunkRadiusUpdated = pk.ChunkRadius
					note = fmt.Sprintf("radius=%d", pk.ChunkRadius)
				}

			case packet.IDNetworkChunkPublisherUpdate:
				var pk packet.NetworkChunkPublisherUpdate
				if err := decodePkt(&pk, rp.body); err == nil {
					res.PubUpdateCount++
					res.LastPubRadiusBlocks = pk.Radius
					note = fmt.Sprintf("pos=(%d,%d,%d) r=%d", pk.Position[0], pk.Position[1], pk.Position[2], pk.Radius)
				}

			case packet.IDLevelChunk:
				if res.LevelChunkCount == 0 {
					res.TimeToFirstChunkMs = nowMs
				}
				res.LevelChunkCount++
				res.LevelChunkRawBytes += int64(len(rp.payload))
				if opts.recordTimeline && res.LevelChunkCount > 5 {
					continue
				}

			case packet.IDSubChunk:
				res.SubChunkCount++
				res.SubChunkRawBytes += int64(len(rp.payload))
				if opts.recordTimeline && res.SubChunkCount > 5 {
					continue
				}

			case packet.IDPacketViolationWarning:
				var pk packet.PacketViolationWarning
				if err := decodePkt(&pk, rp.body); err == nil {
					msg := fmt.Sprintf("type=%d sev=%d pkt=%d msg=%q", pk.Type, pk.Severity, pk.PacketID, pk.ViolationContext)
					res.Violations = append(res.Violations, msg)
					note = msg
				}
			}

			if opts.recordTimeline && (!spawned || time.Since(spawnTime) < 1500*time.Millisecond) {
				if rp.id == packet.IDResourcePackChunkData && len(packTransfers) > 0 {
					// Keep first 3 and last chunk record per pack in timeline to stay compact
					var cur *PackTransferRecord
					for _, pt := range packTransfers {
						cur = pt
					}
					if cur != nil && cur.ChunksReceived > 3 && uint32(cur.ChunksReceived) < cur.ChunkCount {
						continue
					}
				}
				res.Timeline = append(res.Timeline, PacketRecord{
					Seq: seq, Dir: "S->C", ElapsedMs: nowMs, ID: rp.id, Name: pn,
					UncompBytes: len(rp.payload), BatchWireLen: bi.wireLen, BatchRawLen: bi.rawLen,
					BatchCompAlg: algStr, BatchSize: len(bi.packets), Note: note,
				})
			}
		}
	}

	res.OK = spawned
	res.TimeToPostSpawnMs = el()
	if !spawned && res.Error == "" {
		res.Error = "did not reach PlayStatus(PlayerSpawn)"
	}
	finishStats()
	return res
}

type rawEmptyPacket struct{ id uint32 }

func (r *rawEmptyPacket) ID() uint32             { return r.id }
func (r *rawEmptyPacket) Marshal(io protocol.IO) {}

func sendBurst(sess *bedrockSession, kind string, count int) int {
	sent := 0
	for i := 0; i < count; i++ {
		var pk packet.Packet
		switch kind {
		case "text":
			pk = &packet.Text{TextType: packet.TextTypeChat, Message: fmt.Sprintf("burst-%d", i)}
		case "bookedit":
			pk = &packet.BookEdit{ActionType: packet.BookActionReplacePage, PageNumber: 0, Text: "x"}
		case "subchunk":
			pk = &packet.SubChunkRequest{Dimension: 0, Position: protocol.SubChunkPos{0, 0, 0}, Offsets: []protocol.SubChunkOffset{{0, 0, 0}}}
		case "matchmaking_cancel":
			pk = &rawEmptyPacket{id: 356}
		default:
			pk = &packet.Text{TextType: packet.TextTypeChat, Message: fmt.Sprintf("burst-%d", i)}
		}
		if _, _, err := sess.sendPackets(pk); err != nil {
			break
		}
		sent++
	}
	return sent
}

func main() {
	mode := flag.String("mode", "single", "ping | single | concurrent")
	addr := flag.String("addr", "http://127.0.0.1:19532", "BDS NetherNet HTTP signaling URL")
	user := flag.String("user", "WireProbe", "username prefix")
	proto := flag.Int("proto", int(protocol.CurrentProtocol), "protocol version")
	ver := flag.String("version", protocol.CurrentVersion, "client GameVersion string")
	legacy := flag.Bool("legacy-login", false, "use legacy self-signed chain login format")
	packMode := flag.String("pack-mode", "accept", "accept | refuse | all")
	reqRadius := flag.Int("radius", 12, "RequestChunkRadius value (0 to skip)")
	postWait := flag.Int("post-spawn-ms", 1500, "ms to wait after PlayerSpawn for chunk burst")
	timeline := flag.Bool("timeline", true, "include per-packet timeline")
	timeoutMs := flag.Int("timeout-ms", 20000, "overall join timeout ms")
	clients := flag.Int("clients", 5, "concurrent client count (mode=concurrent)")
	burstPkt := flag.String("burst-pkt", "", "text | bookedit | subchunk | matchmaking_cancel")
	burstCount := flag.Int("burst-count", 0, "number of burst packets to send after spawn")
	burstWait := flag.Int("burst-wait-ms", 2000, "ms to wait after burst")
	flag.Parse()

	enc := json.NewEncoder(os.Stdout)
	enc.SetIndent("", "  ")

	switch *mode {
	case "ping":
		ctx, cancel := context.WithTimeout(context.Background(), time.Duration(*timeoutMs)*time.Millisecond)
		defer cancel()
		start := time.Now()
		st, err := endpoint.NewClient().Status(ctx, *addr)
		rtt := float64(time.Since(start).Microseconds()) / 1000.0
		out := map[string]any{"ok": err == nil, "rtt_ms": rtt, "status": st}
		if err != nil {
			out["error"] = err.Error()
		}
		_ = enc.Encode(out)
	case "single":
		res := runSingleJoin(runOpts{
			addr: *addr, username: *user, proto: int32(*proto), version: *ver,
			legacyLogin: *legacy, packMode: *packMode, reqRadius: int32(*reqRadius),
			postSpawnWaitMs: *postWait, recordTimeline: *timeline,
			timeout: time.Duration(*timeoutMs)*time.Millisecond,
			burstPkt: *burstPkt, burstCount: *burstCount, burstWaitMs: *burstWait,
		})
		_ = enc.Encode(res)
	case "concurrent":
		n := *clients
		results := make([]JoinResult, n)
		var wg sync.WaitGroup
		start := time.Now()
		for i := 0; i < n; i++ {
			wg.Add(1)
			go func(idx int) {
				defer wg.Done()
				results[idx] = runSingleJoin(runOpts{
					addr: *addr, username: fmt.Sprintf("%s%d", *user, idx+1),
					proto: int32(*proto), version: *ver, legacyLogin: *legacy,
					packMode: *packMode, reqRadius: int32(*reqRadius),
					postSpawnWaitMs: *postWait, recordTimeline: false,
					timeout: time.Duration(*timeoutMs)*time.Millisecond,
				})
			}(i)
		}
		wg.Wait()
		wallMs := float64(time.Since(start).Microseconds()) / 1000.0
		_ = enc.Encode(map[string]any{
			"clients": n,
			"wall_ms": wallMs,
			"results": results,
		})
	default:
		fmt.Fprintf(os.Stderr, "unknown mode: %s\n", *mode)
		os.Exit(2)
	}
}
