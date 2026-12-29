import { passwordRequest } from './password.js';

// 部署環境提供金鑰。瀏覽器只收到結果代號。
Deno.serve((req:Request)=>passwordRequest(req,(name:string)=>Deno.env.get(name),fetch));
