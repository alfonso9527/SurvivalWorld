// 網頁與註冊服務共用。範圍需與資料庫的 nickname 欄位一致。
export const nicknameHint='限 1～8 字，可用中文、英文字母、數字或底線。';
export const validNickname=value=>typeof value==='string' && /^[\u3400-\u4dbf\u4e00-\u9fffA-Za-z0-9_]{1,8}$/.test(value);
