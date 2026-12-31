const target = process.env.GATEWAY_URL;
if (!target) throw new Error('Set GATEWAY_URL before running Angular development server');
module.exports = Object.fromEntries(['/api','/ws','/docs'].map(path => [path, {target, secure:false, changeOrigin:true, ws:path==='/ws', logLevel:'warn'}]));
