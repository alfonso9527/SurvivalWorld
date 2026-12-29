// 網頁與兩個內測函式共用同一套格式規則。帳號由呼叫端去除前後空白並轉為小寫。
export const betaAccountAllowed=name=>typeof name==='string' && /^[a-z][a-z0-9_]{2,19}$/.test(name);

// 半形可見字元從驚嘆號到波浪號，包含英文字母、數字和標點符號。密碼不做任何轉換。
export const betaNewPasswordAllowed=value=>typeof value==='string' && /^[!-~]{6,72}$/.test(value);

// 舊版允許非半形字元及空格。僅登入和核對原密碼時相容，仍由 Auth 驗證原文。
export function betaExistingPasswordAllowed(value){
  return betaNewPasswordAllowed(value) || (typeof value==='string' && value.length>=10 &&
    value.length<=72 && !!value.trim() && new TextEncoder().encode(value).length<=72);
}
