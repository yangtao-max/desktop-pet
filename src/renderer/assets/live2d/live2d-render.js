/**
 * Live2D 渲染器 - 使用 PixiJS
 * 简化版，专注于正确显示角色纹理
 */

class Live2DRenderer {
  constructor(canvas) {
    this.canvas = canvas
    this.app = null
    this.model = null
    this.isRunning = false
    this.mouthOpenness = 0
    this.time = 0
  }

  async loadModel(modelUrl, motionsyncUrl) {
    console.log('Live2DRenderer.loadModel called:', modelUrl)
    
    // 等待 PIXI 加载
    if (!window.PIXI) {
      console.log('Waiting for PIXI...')
      await this.waitForPIXI()
    }
    
    console.log('PIXI available:', !!window.PIXI)

    // 清理之前的实例
    this.destroy()

    try {
      // 加载模型 JSON 获取纹理路径
      console.log('Fetching model JSON...')
      const modelRes = await fetch(modelUrl)
      if (!modelRes.ok) {
        throw new Error(`Failed to load model JSON: ${modelRes.status}`)
      }
      const modelData = await modelRes.json()
      console.log('Model data:', modelData)
      
      // 获取纹理路径
      const basePath = modelUrl.substring(0, modelUrl.lastIndexOf('/') + 1)
      const texturePath = basePath + modelData.FileReferences.Textures[0]
      console.log('Texture path:', texturePath)
      
      // 创建 PIXI 应用
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      console.log('Creating PIXI app, canvas size:', this.canvas.width, 'x', this.canvas.height)
      
      this.app = new PIXI.Application({
        view: this.canvas,
        width: this.canvas.width,
        height: this.canvas.height,
        resolution: dpr,
        autoDensity: true,
        backgroundAlpha: 0,
        antialias: true,
      })
      
      console.log('PIXI app created')
      
      // 加载纹理
      console.log('Loading texture...')
      const texture = await this.loadTexture(texturePath)
      console.log('Texture loaded:', texture.width, 'x', texture.height)
      
      // 创建精灵
      this.model = new PIXI.Sprite(texture)
      this.model.anchor.set(0.5, 0.5)
      
      // 计算缩放 - 让角色填满画布但保持比例
      const viewW = this.canvas.width
      const viewH = this.canvas.height
      const textureW = texture.width
      const textureH = texture.height
      
      // 计算适合的缩放比例
      const scaleX = (viewW * 0.95) / textureW
      const scaleY = (viewH * 0.95) / textureH
      const scale = Math.min(scaleX, scaleY)
      
      console.log('Scale calculated:', scale, 'view:', viewW, 'x', viewH, 'texture:', textureW, 'x', textureH)
      
      this.model.scale.set(scale)
      this.model.position.set(viewW / 2, viewH / 2)
      
      this.app.stage.addChild(this.model)
      
      // 启动动画
      this.isRunning = true
      this.animate()
      
      console.log('Live2D model loaded and displayed successfully')
      return true
    } catch (err) {
      console.error('Live2D load error:', err)
      this.destroy()
      throw err
    }
  }
  
  waitForPIXI() {
    return new Promise((resolve, reject) => {
      let attempts = 0
      const maxAttempts = 100
      
      const check = () => {
        attempts++
        if (window.PIXI) {
          resolve()
        } else if (attempts >= maxAttempts) {
          reject(new Error('PIXI not loaded after timeout'))
        } else {
          setTimeout(check, 50)
        }
      }
      check()
    })
  }
  
  loadTexture(url) {
    return new Promise((resolve, reject) => {
      // 使用 PIXI.Loader 加载纹理
      const loader = new PIXI.Loader()
      loader.add('modelTexture', url)
      loader.load((loader, resources) => {
        if (resources.modelTexture && resources.modelTexture.texture) {
          resolve(resources.modelTexture.texture)
        } else {
          reject(new Error('Failed to load texture'))
        }
      })
      loader.onError.add((err) => {
        reject(err)
      })
    })
  }

  animate() {
    if (!this.isRunning || !this.app) return
    
    this.time += 0.016
    
    if (this.model) {
      // 呼吸动画 - 轻微上下浮动
      const breathOffset = Math.sin(this.time * 1.5) * 3
      this.model.position.y = (this.canvas.height / 2) + breathOffset
      
      // 眨眼效果 - 随机触发
      if (Math.random() < 0.005) {
        this.triggerBlink()
      }
    }
    
    requestAnimationFrame(() => this.animate())
  }

  setMouthOpenness(value) {
    this.mouthOpenness = Math.max(0, Math.min(1, value))
    // 可以通过缩放模拟嘴型变化
    if (this.model && this.mouthOpenness > 0.1) {
      // 轻微放大表示说话
      const baseScale = this.model.scale.x
      const talkScale = baseScale * (1 + this.mouthOpenness * 0.02)
      this.model.scale.set(talkScale)
    }
  }

  triggerBlink() {
    if (!this.model || this.isBlinking) return
    
    this.isBlinking = true
    const baseScaleX = this.model.scale.x
    let frame = 0
    const totalFrames = 15
    
    const blinkAnim = () => {
      frame++
      const progress = frame / totalFrames
      
      if (progress >= 1) {
        this.model.scale.y = baseScaleX
        this.isBlinking = false
        return
      }
      
      // 闭眼再睁眼
      const eyeScale = 1 - Math.sin(progress * Math.PI) * 0.4
      this.model.scale.y = baseScaleX * eyeScale
      
      requestAnimationFrame(blinkAnim)
    }
    
    blinkAnim()
  }

  destroy() {
    this.isRunning = false
    
    if (this.app) {
      this.app.destroy(true)
      this.app = null
    }
    
    this.model = null
  }
}

// 导出到全局
window.Live2DRenderer = Live2DRenderer
console.log('Live2DRenderer loaded and registered to window')
