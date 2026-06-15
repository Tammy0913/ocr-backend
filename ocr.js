// Vercel Serverless Function - OCR.space 代理
// 接收图片base64，调用OCR.space API，返回文字

const axios = require('axios');
const FormData = require('form-data');

// 从环境变量读取OCR.space配置
const OCR_SPACE_API_KEY = process.env.OCR_SPACE_API_KEY || 'helloworld';
const OCR_SPACE_URL = 'https://api.ocr.space/parse/image';

module.exports = async (req, res) => {
  // 设置CORS，允许前端网页跨域调用
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  
  if (req.method !== 'POST') {
    return res.status(405).json({ error: '只支持POST请求' });
  }
  
  try {
    const { image } = req.body;
    
    if (!image) {
      return res.status(400).json({ error: '缺少图片数据，请提供base64编码的图片' });
    }
    
    // 去掉base64前缀（如果有）
    const base64Data = image.replace(/^data:image\/(png|jpeg|jpg|webp);base64,/, '');
    
    // 构建multipart/form-data请求
    const formData = new FormData();
    formData.append('base64Image', base64Data);
    formData.append('apikey', OCR_SPACE_API_KEY);
    formData.append('language', 'chs');      // 中文简体
    formData.append('detectOrientation', 'true');
    formData.append('scale', 'true');
    formData.append('OCREngine', '2');       // 引擎2更精确
    
    const { data: ocrData } = await axios.post(OCR_SPACE_URL, formData, {
      headers: {
        ...formData.getHeaders(),
      },
      timeout: 30000
    });
    
    if (ocrData.IsErroredOnProcessing) {
      return res.status(500).json({
        error: 'OCR.space返回错误',
        message: ocrData.ErrorMessage || '未知错误'
      });
    }
    
    // 提取文字结果
    const text = ocrData.ParsedResults && ocrData.ParsedResults.length > 0
      ? ocrData.ParsedResults[0].ParsedText.trim()
      : '';
    
    return res.json({
      success: true,
      text: text,
      raw: {
        ParsedResults: ocrData.ParsedResults,
        OCRExitCode: ocrData.OCRExitCode
      }
    });
    
  } catch (err) {
    console.error('OCR处理错误:', err.message);
    return res.status(500).json({ error: 'OCR处理失败: ' + err.message });
  }
};
