import "server-only";
import {createCipheriv,createDecipheriv,randomBytes} from "node:crypto";
import {readFileSync,writeFileSync,renameSync,mkdirSync} from "node:fs";
import {join,isAbsolute} from "node:path";

const allowed = {
 X_CLIENT_ID:/^\S{8,512}$/, X_CLIENT_SECRET:/^\S{8,1024}$/,
 STRIPE_TEST_SECRET_KEY:/^(?:sk|rkcs)_test_[a-zA-Z0-9]+$/, STRIPE_TEST_PRICE_ID:/^price_[a-zA-Z0-9]+$/,STRIPE_TEST_WEBHOOK_SECRET:/^whsec_[a-zA-Z0-9]+$/,
 EXTRA_API_KEY:/^\S{4,1024}$/,EXTRA_API_SECRET:/^\S{4,1024}$/
};
type Values=Record<string,string>;
export function vaultReady(){
 return /^[\da-f]{64}$/i.test(process.env.LAUNCHPERKS_VAULT_KEY||"") && isAbsolute(process.env.LAUNCHPERKS_VAULT_DIR||"");
}
function config(){
 const dir=process.env.LAUNCHPERKS_VAULT_DIR!;
 return {dir,file:join(dir,"providers.enc"),key:Buffer.from(process.env.LAUNCHPERKS_VAULT_KEY!,"hex")};
}
function stored():Values{
 if(!vaultReady())return {};
 const {file,key}=config();
 let bytes:Buffer;
 try{bytes=readFileSync(file)}catch(e){if((e as NodeJS.ErrnoException).code==="ENOENT")return {};throw e}
 const decipher=createDecipheriv("aes-256-gcm",key,bytes.subarray(0,12));
 decipher.setAuthTag(bytes.subarray(12,28));
 return JSON.parse(Buffer.concat([decipher.update(bytes.subarray(28)),decipher.final()]).toString("utf8"));
}
export function providerEnv(){
 const result:Record<string,string|undefined>={};
 const vault=stored();
 for(const name of Object.keys(allowed))result[name]=vault[name]||process.env[name];
 return result;
}
export function storeProviders(values:Values,remove:string[]){
 if(!vaultReady())return false;
 const changes=Object.entries(values).filter(([,v])=>v.trim());
 if(!changes.length&&!remove.length)return false;
 if(remove.some(k=>!Object.hasOwn(allowed,k)))return false;
 for(const [name,v] of changes){
 if(!Object.hasOwn(allowed,name)||!allowed[name as keyof typeof allowed].test(v.trim()))return false;
 }
 const data=stored();
 for(const name of remove)delete data[name];
 for(const [k,v] of changes)data[k]=v.trim();
 const {dir,file,key}=config();
 mkdirSync(dir,{recursive:true,mode:0o700});
 const iv=randomBytes(12),cipher=createCipheriv("aes-256-gcm",key,iv);
 const output=Buffer.concat([cipher.update(JSON.stringify(data)),cipher.final()]);
 const temp=file+"."+iv.toString("hex");
 writeFileSync(temp,Buffer.concat([iv,cipher.getAuthTag(),output]),{flag:"wx",mode:0o600});
 renameSync(temp,file);
 return true;
}
