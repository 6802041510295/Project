import {error,json} from './http';
const cookieName='__Host-dm_email';
const cookie=(token:string)=>cookieName+'='+token+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+(token?3500:0);
class AuthError extends Error {}
async function firebase(key:string,action:string,body:object){
  const response=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:'+action+'?key='+encodeURIComponent(key),{
    method:'POST',headers:{'Content-Type':'application/json','X-Firebase-Locale':'th'},body:JSON.stringify(body),signal:AbortSignal.timeout(10000)
  });
  const data=await response.json();
  if(!response.ok) throw new AuthError(data.error?.message?.split(' ')[0]||'unavailable');
  return data;
}
async function lookup(key:string,idToken:string){
  const user=(await firebase(key,'lookup',{idToken})).users?.[0];
  if(!user?.localId||!user.email||user.disabled) return null;
  return user;
}
export async function viewer(request:Request,key:string){
  const token=request.headers.get('cookie')?.split(/;\s*/).find(c=>c.startsWith(cookieName+'='))?.slice(cookieName.length+1);
  if(!key||!token) return null;
  try{
    const user=await lookup(key,token);
    if(user?.emailVerified!==true) return null;
    return {id:user.localId,name:user.displayName||user.email,role:'student',method:'password'};
  }catch(e){
    if(e instanceof AuthError && ['INVALID_ID_TOKEN','TOKEN_EXPIRED','USER_NOT_FOUND','USER_DISABLED'].includes(e.message)) return null;
    throw e;
  }
}
export async function auth(request:Request,key:string,path:string){
  try {
    if(path==='/api/learning/session'&&request.method==='GET')
      return json({viewer:await viewer(request,key),chatGptSignIn:false,googleSignIn:false,emailSignIn:false,configured:!!key});
    if(request.method!=='POST'||request.headers.get('origin')!==new URL(request.url).origin||
        request.headers.get('content-type')?.split(';')[0]!=='application/json') return error(403,'forbidden');
    if(path==='/api/auth/email/sign-out') return json({},200,cookie(''));
    if(!key) return error(503,'not_configured');
    const action=path.match(/^\/api\/auth\/password\/(login|register|forgot|resend)$/)?.[1];
    if(!action) return error(404,'not_found');
    const text=await request.text();
    if(text.length>4096) return error(400,'invalid_email');
    const body=JSON.parse(text);
    const email=String(body.email||'').trim().toLowerCase();
    if(!/^\S+@\S+\.\S+$/.test(email)||email.length>254) return error(400,'invalid_email');
    if(action==='forgot'){
      try{await firebase(key,'sendOobCode',{requestType:'PASSWORD_RESET',email});}
      catch(e){if(!(e instanceof AuthError&&e.message==='EMAIL_NOT_FOUND'))throw e;}
      return json({sent:true});
    }
    const password=body.password;
    if(typeof password!=='string'||!password||password.length>128||(action==='register'&&password.length<8))return error(400,'password_length');
    const name=String(body.name||'').trim();
    if(action==='register'&&(name.length<2||name.length>100))return error(400,'invalid_name');
    const {idToken}=await firebase(key,action==='register'?'signUp':'signInWithPassword',{email,password,returnSecureToken:true});
    if(!idToken)return error(403,'invalid_credentials');
    if(action==='register') await firebase(key,'update',{idToken,displayName:name,returnSecureToken:false});
    const user=await lookup(key,idToken);
    if(!user)return error(403,'invalid_credentials');
    if(user.emailVerified!==true){
      if(action==='login')return error(403,'unverified');
      await firebase(key,'sendOobCode',{idToken,requestType:'VERIFY_EMAIL'});
      return json({sent:true});
    }
    return json({signedIn:true},200,cookie(idToken));
  }catch(e){
    const code=e instanceof AuthError?e.message:'';
    if(['EMAIL_NOT_FOUND','INVALID_EMAIL','INVALID_PASSWORD','USER_DISABLED','INVALID_LOGIN_CREDENTIALS'].includes(code))return error(401,'invalid_credentials');
    if(code==='EMAIL_EXISTS')return error(409,'registration_unavailable');
    if(code==='WEAK_PASSWORD'||code==='PASSWORD_DOES_NOT_MEET_REQUIREMENTS')return error(400,'password_length');
    if(code.startsWith('TOO_MANY')||code==='QUOTA_EXCEEDED')return error(429,'password_try_later');
    return error(503,'unavailable');
  }
}
