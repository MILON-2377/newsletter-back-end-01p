// src/config/proxy.config.ts

if (!global._proxyConfigured) {
  global._proxyConfigured = true;

  process.env.GLOBAL_AGENT_HTTPS_PROXY = "http://127.0.0.1:7890";
  process.env.NO_PROXY = "localhost,127.0.0.1,10.0.0.0/8,172.16.0.0/12,192.168.0.0/16,.mongodb.net,.mongo.mongodb.com";

  require("global-agent/bootstrap");
  console.log("Proxy configured: Firebase via proxy | MongoDB direct");
}