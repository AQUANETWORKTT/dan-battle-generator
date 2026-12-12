export const KYRAN_ASH_KEY = "firstclassagencykyranash";
export const KYRAN_ASH_SAVED_KEY = "firstclassagencykyranashoutlookcom";
// The standalone Kyran address is a separate manager again. Only legacy
// Ash addresses follow the retained kyranash mailbox, now owned by Ash.
const aliases = new Set(["firstclassagencyash", "ashwalbridgeaolcom", "ashwalbridge", KYRAN_ASH_KEY]);
export function recruitmentManagerIdentity(raw:string):string {
 const key=raw.trim().toLowerCase().replace(/[^a-z0-9]/g, "").replace(/(outlook|gmail|mail)com$/, "");
 return key==='firstclassagencycreators'?'firstclassagencydan':aliases.has(key)?KYRAN_ASH_KEY:key;
}
