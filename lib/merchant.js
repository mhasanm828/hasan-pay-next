// Merchant identity helpers (pure, safe on client + server).
// merchant_id is PUBLIC: it goes in checkout links (?mid=HP-...) so the
// checkout knows whose payment options/settings to show. It is derived
// deterministically from the user's uuid. The secret API key
// (hp_live_...) is separate and only its SHA-256 hash is stored.
export function merchantIdFor(uuid){
 const hex=String(uuid||'').replace(/-/g,'').toLowerCase();
 if(!/^[0-9a-f]{10,}$/.test(hex))return null;
 return 'HP-'+hex.slice(0,10).toUpperCase();
}
export const isMerchantId=v=>/^HP-[0-9A-F]{10}$/.test(String(v||'').trim());
// Accept user-typed / env-copied ids case-insensitively; returns the
// canonical uppercase form, or '' when it is not a merchant id at all.
export function normalizeMerchantId(v){
 const s=String(v||'').trim().toUpperCase();
 return isMerchantId(s)?s:'';
}
