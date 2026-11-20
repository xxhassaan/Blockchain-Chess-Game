import http from 'node:http';
import {pathToFileURL} from 'node:url';
const filename=process.argv[2],port=Number(process.argv[3]||4390);
const {default:worker}=await import(pathToFileURL(filename));
const env={CHESS_REWARD_SIGNER_KEY:process.env.CHESS_REWARD_SIGNER_KEY||'',...(process.env.CHESS_RPC_URL?{CHESS_RPC_URL:process.env.CHESS_RPC_URL}:{})};
const server=http.createServer(async(req,res)=>{
  try{
    const chunks=[];for await(const chunk of req)chunks.push(chunk);
    const request=new Request(`http://127.0.0.1:${port}${req.url}`,{method:req.method,headers:req.headers,...(!['GET','HEAD'].includes(req.method)?{body:Buffer.concat(chunks)}:{})});
    const result=await worker.fetch(request,env);
    res.writeHead(result.status,Object.fromEntries(result.headers));res.end(Buffer.from(await result.arrayBuffer()));
  }catch{res.writeHead(500,{'content-type':'text/plain'});res.end('Preview request failed.');}
});
server.listen(port,'127.0.0.1',()=>console.log(`Local: http://127.0.0.1:${port}/`));
