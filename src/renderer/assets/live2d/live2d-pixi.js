/**
 * Live2D 渲染器 - 使用 PixiJS 和 pixi-live2d-display
 * 通过全局变量方式加载（兼容 Electron）
 */

// 等待依赖加载
function waitForDeps() {
  return new Promise((resolve, reject) => {
    let attempts = 0
    const maxAttempts = 50
    
    function check() {
      attempts++
      if (window.PIXI && window.Live2DCubismCore) {
        resolve()
      } else if (attempts >= maxAttempts) {
        reject(new Error('Dependencies not loaded after timeout'))
      } else {
        setTimeout(check, 100)
      }
    }
    check()
  })
}

class Live2DRenderer {
  constructor(canvas) {
    this.canvas = canvas
    this.app = null
    this.model = null
    this.motionSync = null
    this.isRunning = false
    this.mouthOpenness = 0
    this.audioBuffer = new Float32Array(1024)
    this.lastUpdateTime = 0
  }

  async loadModel(modelUrl, motionsyncUrl) {
    await waitForDeps()
    
    if (!window.PIXI) {
      throw new Error('PIXI not available')
    }

    // 清理之前的实例
    this.destroy()

    // 创建 PIXI 应用
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    this.app = new PIXI.Application({
      view: this.canvas,
      width: this.canvas.width,
      height: this.canvas.height,
      resolution: dpr,
      autoDensity: true,
      backgroundAlpha: 0,
      antialias: true,
    })

    try {
      // 使用 pixi-live2d-display 加载模型
      // 注意：pixi-live2d-display 需要特殊处理才能在浏览器直接使用
      // 这里我们使用简化的方式加载
      
      console.log('Loading Live2D model:', modelUrl)
      
      // 尝试加载模型 JSON
      const modelRes = await fetch(modelUrl)
      if (!modelRes.ok) {
        throw new Error(`Failed to load model: ${modelRes.status}`)
      }
      const modelData = await modelRes.json()
      console.log('Model data loaded:', modelData)
      
      // 获取纹理路径
      const basePath = modelUrl.substring(0, modelUrl.lastIndexOf('/') + 1)
      const texturePath = basePath + modelData.FileReferences.Textures[0]
      
      // 加载纹理图片
      const texture = await this.loadTexture(texturePath)
      
      // 创建精灵显示角色
      this.model = new PIXI.Sprite(texture)
      this.model.anchor.set(0.5, 0.5)
      
      // 设置缩放和位置
      const viewW = this.canvas.width
      const viewH = this.canvas.height
      const scale = Math.min(
        (viewW * 0.9) / this.model.width,
        (viewH * 0.9) / this.model.height,
      )
      this.model.scale.set(scale)
      this.model.position.set(viewW / 2, viewH / 2)
      
      this.app.stage.addChild(this.model)
      
      // 启动动画循环
      this.isRunning = true
      this.startAnimationLoop()
      
      console.log('Live2D model loaded successfully')
      return true
    } catch (err) {
      this.destroy()
      throw err
    }
  }
  
  loadTexture(url) {
    return new Promise((resolve, reject) => {
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => {
        const texture = PIXI.Texture.from(img)
        resolve(texture)
      }
      img.onerror = reject
      img.src = url
    })
  }

  startAnimationLoop() {
    if (!this.isRunning || !this.app) return
    
    this.app.ticker.add((delta) => {
      this.update(delta)
    })
  }
  
  update(delta) {
    const now = Date.now()
    const time = now / 1000
    
    if (this.model) {
      // 呼吸动画
      const breathY = Math.sin(time * 2) * 2
      this.model.position.y = (this.canvas.height / 2) + breathY
      
      // 眨眼效果（通过缩放模拟）
      const blinkPhase = (time % 4) / 4
      if (blinkPhase > 0.95) {
        const blinkProgress = (blinkPhase - 0.95) / 0.05
        const eyeScale = 1 - Math.sin(blinkProgress * Math.PI) * 0.3
        this.model.scale.y = this.model.scale.x * eyeScale
      } else {
        this.model.scale.y = this.model.scale.x
      }
    }
  }

  setMouthOpenness(value) {
    this.mouthOpenness = Math.max(0, Math.min(1, value))
    
    // 这里可以添加嘴型变形逻辑
    // 由于使用静态纹理，暂时通过轻微缩放模拟
    if (this.model && this.mouthOpenness > 0.1) {
      const mouthScale = 1 + this.mouthOpenness * 0.05
      // 只缩放下半部分（需要更复杂的实现）
    }
  }

  triggerBlink() {
    // 立即触发眨眼
    if (this.model) {
      let blinkFrame = 0
      const blinkAnim = setInterval(() => {
        blinkFrame++
        const progress = blinkFrame / 10
        if (progress >= 1) {
          this.model.scale.y = this.model.scale.x
          clearInterval(blinkAnim)
        } else {
          const eyeScale = 1 - Math.sin(progress * Math.PI) * 0.3
          this.model.scale.y = this.model.scale.x * eyeScale
        }
      }, 16)
    }
  }

  destroy() {
    this.isRunning = false
    
    if (this.app) {
      this.app.destroy(false, {
        children: true,
        texture: true,
        baseTexture: true,
      })
      this.app = null
    }
    
    this.model = null
  }
}

// 导出到全局
window.Live2DRenderer = Live2DRenderer
