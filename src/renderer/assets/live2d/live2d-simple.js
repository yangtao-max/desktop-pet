/**
 * 简化版 Live2D 渲染器
 * 使用纹理图片 + 嘴型动画
 */

class SimpleLive2DRenderer {
  constructor(canvas) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')
    this.textureImg = null
    this.mouthOpenness = 0
    this.eyeBlinkProgress = 1
    this.headBobY = 0
    this.time = 0
    this.isRunning = false
    
    // 嘴型参数（根据 kei_vowels_pro 模型调整）
    this.mouthConfig = {
      x: 0.5,      // 嘴型相对中心 X
      y: 0.58,     // 嘴型相对中心 Y（调整以适应 kei 模型）
      width: 0.12, // 嘴型宽度比例
      height: 0.08 // 嘴型高度比例
    }
  }
  
  async loadModel(texturePath) {
    return new Promise((resolve, reject) => {
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => {
        this.textureImg = img
        console.log('Live2D texture loaded:', texturePath, 'size:', img.width, 'x', img.height)
        resolve()
      }
      img.onerror = (e) => {
        console.error('Failed to load texture:', texturePath, e)
        reject(new Error('Failed to load texture: ' + texturePath))
      }
      img.src = texturePath
    })
  }
  
  start() {
    this.isRunning = true
    this.animate()
  }
  
  stop() {
    this.isRunning = false
  }
  
  setMouthOpenness(value) {
    this.mouthOpenness = Math.max(0, Math.min(1, value))
  }
  
  triggerBlink() {
    this.eyeBlinkProgress = 0
    const blink = setInterval(() => {
      this.eyeBlinkProgress += 0.2
      if (this.eyeBlinkProgress >= 1) {
        this.eyeBlinkProgress = 1
        clearInterval(blink)
      }
    }, 16)
  }
  
  animate() {
    if (!this.isRunning) return
    
    this.time += 0.016
    this.headBobY = Math.sin(this.time * 0.8) * 2
    
    this.draw()
    requestAnimationFrame(() => this.animate())
  }
  
  draw() {
    const ctx = this.ctx
    const canvas = this.canvas
    const w = canvas.width
    const h = canvas.height
    
    ctx.clearRect(0, 0, w, h)
    
    if (!this.textureImg) return
    
    const cx = w / 2
    const cy = h / 2 + this.headBobY
    
    // 计算绘制尺寸（保持比例，填满画布）
    const imgAspect = this.textureImg.width / this.textureImg.height
    const canvasAspect = w / h
    let drawW, drawH, drawX, drawY
    
    if (imgAspect > canvasAspect) {
      drawH = h * 0.95
      drawW = drawH * imgAspect
      drawX = (w - drawW) / 2
      drawY = h * 0.025
    } else {
      drawW = w * 0.95
      drawH = drawW / imgAspect
      drawX = w * 0.025
      drawY = (h - drawH) / 2
    }
    
    // 绘制角色图片
    ctx.save()
    
    // 眨眼效果 - 通过缩放 Y 轴实现
    const eyeScale = 0.9 + this.eyeBlinkProgress * 0.1
    ctx.translate(cx, cy)
    ctx.scale(1, eyeScale)
    ctx.translate(-cx, -cy)
    
    ctx.drawImage(this.textureImg, drawX, drawY, drawW, drawH)
    ctx.restore()
    
    // 绘制嘴型（叠加层）
    if (this.mouthOpenness > 0.05) {
      this.drawMouth(cx, cy, drawW, drawH)
    }
  }
  
  drawMouth(cx, cy, drawW, drawH) {
    const ctx = this.ctx
    const config = this.mouthConfig
    
    // 嘴型位置和大小
    const mouthX = cx + (config.x - 0.5) * drawW
    const mouthY = cy + (config.y - 0.5) * drawH
    const mouthW = drawW * config.width
    const mouthH = drawH * config.height * (0.3 + this.mouthOpenness * 0.7)
    
    // 绘制嘴型内部（深色）
    ctx.fillStyle = 'rgba(180, 80, 80, 0.7)'
    ctx.beginPath()
    ctx.ellipse(mouthX, mouthY, mouthW / 2, mouthH / 2, 0, 0, Math.PI * 2)
    ctx.fill()
    
    // 绘制嘴型高光（模拟口腔内部）
    if (this.mouthOpenness > 0.3) {
      ctx.fillStyle = 'rgba(220, 120, 120, 0.5)'
      ctx.beginPath()
      ctx.ellipse(mouthX, mouthY - mouthH * 0.1, mouthW * 0.6, mouthH * 0.3, 0, 0, Math.PI * 2)
      ctx.fill()
    }
    
    // 嘴型轮廓
    ctx.strokeStyle = 'rgba(150, 70, 70, 0.4)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.ellipse(mouthX, mouthY, mouthW / 2, mouthH / 2, 0, 0, Math.PI * 2)
    ctx.stroke()
  }
}

// 导出到全局
window.SimpleLive2DRenderer = SimpleLive2DRenderer
