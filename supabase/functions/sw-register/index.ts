import { registerRequest } from './register.js';

Deno.serve((req:Request)=>registerRequest(req,(name:string)=>Deno.env.get(name),fetch));
