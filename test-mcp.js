// MCP 功能测试脚本
const { spawn } = require('child_process');
const path = require('path');

console.log('启动 MCP 服务器测试...\n');

// 启动 MCP 服务器
const mcpPath = path.join(__dirname, 'dist', 'main', 'index.js');
const mcp = spawn('node', [mcpPath, '--mcp-server']);

let responseBuffer = '';

mcp.stdout.on('data', (data) => {
  responseBuffer += data.toString();
  const lines = responseBuffer.split('\n');
  for (let i = 0; i < lines.length - 1; i++) {
    try {
      const response = JSON.parse(lines[i]);
      console.log('响应:', JSON.stringify(response, null, 2));
    } catch (e) {
      console.log('输出:', lines[i]);
    }
  }
  responseBuffer = lines[lines.length - 1];
});

function sendRequest(request) {
  console.log('\n发送:', request.method);
  mcp.stdin.write(JSON.stringify(request) + '\n');
}

setTimeout(() => {
  sendRequest({
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: { name: 'test', version: '1.0.0' }
    }
  });
}, 1000);

setTimeout(() => {
  sendRequest({
    jsonrpc: '2.0',
    id: 2,
    method: 'tools/list',
    params: {}
  });
}, 2000);

setTimeout(() => {
  console.log('\n测试完成');
  mcp.kill();
  process.exit(0);
}, 5000);
