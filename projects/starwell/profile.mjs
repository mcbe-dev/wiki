// Keep the full pack and the smaller download in separate directories.
export const lite=process.argv.includes("--lite");
export const out=lite?"build/lite/":"build/";
export const title=lite?"STARWELL · Lite":"STARWELL";
