// 测试小米 TTS API
const xiaomiUrl = 'https://api.xiaomimimo.com/v1/chat/completions';
const xiaomiKey = 'sk-e1tgd6dkdxwzv8alkwbg2bqnyn50kuq11abfld88h3qqby2w';

fetch(xiaomiUrl, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${xiaomiKey}`
  },
  body: JSON.stringify({
    model: 'mimo-v2-tts',
    messages: [
      { role: 'user', content: '你好，测试语音' },
      { role: 'assistant', content: '你好，测试语音' }
    ],
    stream: false
  })
})
.then(res => res.json())
.then(data => {
  if (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.audio && data.choices[0].message.audio.data) {
    console.log('✅ 小米 TTS API 测试成功');
    console.log('音频数据长度:', data.choices[0].message.audio.data.length);
  } else {
    console.log('❌ 小米 TTS API 返回格式异常');
    console.log('响应:', JSON.stringify(data, null, 2).slice(0, 500));
  }
})
.catch(err => {
  console.log('❌ 小米 TTS API 调用失败:', err.message);
});
