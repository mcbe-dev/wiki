// Each field has a non-numeric first byte. The three-byte header occurs only once.
export const digits = 20;
export const title = '§2§7§3§6§8§r';
export const fieldWidth = digits + 3; // §e occupies three UTF-8 bytes.
export const ores = ['coal','iron','copper','gold','redstone','lapis','diamond','emerald','ancient_debris'];
export const limits = [
  ['0','64','65','123456789','2147483648','9007199254740993','9223372036854775807','18446744073709551615','99999999999999999999'],
  ['10000','10000','10000','0','10101010','10101010','10101010','1','0'],
];

export function encode(values, mode = 'L') {
  if (values.length !== ores.length || !['L','A','B'].includes(mode)) throw Error('Unexpected record');
  return 'Q' + mode + ':' + values.map(value => {
    if (typeof value !== 'string' || !/^(0|[1-9][0-9]{0,19})$/.test(value)) throw Error('Expected 1 to 20 digits');
    return '§e' + value.padStart(digits, '~');
  }).join('');
}

export function increase(value) {
  if (typeof value !== 'string' || !/^(0|[1-9][0-9]{0,19})$/.test(value)) throw Error('Expected 1 to 20 digits');
  const parts = value.split('');
  for (let i = parts.length - 1; i >= 0; i--) {
    if (parts[i] !== '9') {
      parts[i] = String(Number(parts[i]) + 1);
      return parts.join('');
    }
    parts[i] = '0';
  }
  return parts.length < digits ? '1' + parts.join('') : value;
}
