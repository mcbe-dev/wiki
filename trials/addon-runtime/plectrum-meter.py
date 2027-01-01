"""Read the peak meter for one Minecraft for Windows audio session.

Use Python 3 on Windows with pycaw, comtypes and psutil installed. Supply the PID
for the intended test client and the length of the observation in milliseconds.
This reads no microphone or waveform data and sets no volume or mute controls.
"""
import argparse
import json
import time

import psutil
from pycaw.pycaw import AudioUtilities, IAudioMeterInformation


def meter_for(pid):
    if psutil.Process(pid).name() != "Minecraft.Windows.exe":
        raise ValueError("Expected the Minecraft for Windows client")
    sessions = [s for s in AudioUtilities.GetAllSessions() if s.ProcessId == pid]
    if len(sessions) != 1 or sessions[0].State != 1:
        raise ValueError("Expected one active session for the test client on the default output")
    return sessions[0]._ctl.QueryInterface(IAudioMeterInformation)


def sample(meter, duration_ms):
    peaks = []
    start = time.perf_counter_ns()
    print(json.dumps({"startMs": time.time_ns() // 1_000_000}), flush=True)
    while True:
        elapsed = (time.perf_counter_ns() - start) // 1_000_000
        if elapsed >= duration_ms:
            break
        index = elapsed // 20
        while len(peaks) <= index:
            peaks.append(None)
        value = round(meter.GetPeakValue(), 8)
        if peaks[index] is None or value > peaks[index]:
            peaks[index] = value
        time.sleep(0.005)
    print(json.dumps(peaks))


if __name__ == "__main__":
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("pid", type=int)
    args.add_argument("milliseconds", type=int, choices=range(500, 60001), metavar="500..60000")
    run = args.parse_args()
    sample(meter_for(run.pid), run.milliseconds)
