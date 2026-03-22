/**
 * Live2D 渲染器 - 基于 bukeChat 的实现
 * 使用完整的 Live2D SDK
 */

// 等待依赖加载
function waitForDeps() {
  return new Promise((resolve, reject) => {
    let attempts = 0
    const maxAttempts = 100
    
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
  }

  async loadModel(modelUrl, motionsyncUrl) {
    console.log('Live2DRenderer.loadModel:', modelUrl)
    
    await waitForDeps()
    
    if (!window.PIXI) {
      throw new Error('PIXI not available')
    }
    if (!window.Live2DCubismCore) {
      throw new Error('Live2DCubismCore not available')
    }

    this.destroy()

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
      console.log('Loading Live2D model from:', modelUrl)
      
      // 使用 pixi-live2d-display 的 Live2DModel
      // 注意：这个类可能在模块中，需要通过全局访问
      const Live2DModel = window.PIXI.Live2DModel || window.Live2DModel
      
      if (!Live2DModel) {
        console.error('Available PIXI keys:', Object.keys(window.PIXI).filter(k => k.toLowerCase().includes('live2d')))
        throw new Error('Live2DModel not available')
      }
      
      this.model = await Live2DModel.from(modelUrl, {
        autoInteract: false,
      })
      
      console.log('Live2D model loaded:', this.model)
      
      this.model.interactive = false
      this.model.rotation = 0
      this.model.skew.set(0, 0)

      this.model.anchor.set(0.5, 0.5)
      const viewW = this.canvas.width
      const viewH = this.canvas.height
      const scale = Math.min(
        (viewW * 0.92) / this.model.width,
        (viewH * 0.92) / this.model.height,
        1.4,
      )
      this.model.scale.set(scale)
      this.model.position.set(viewW / 2, viewH * 0.55)

      this.app.stage.addChild(this.model)

      this.focusForward()

      // 尝试初始化 MotionSync
      try {
        const MotionSync = window.MotionSync || window.live2dMotionsync?.MotionSync
        if (MotionSync && this.model.internalModel) {
          this.motionSync = new MotionSync(this.model.internalModel)
          await this.motionSync.loadMotionSyncFromUrl(motionsyncUrl)
          console.log('MotionSync loaded')
        }
      } catch (e) {
        console.warn('MotionSync not available:', e)
      }

      this.isRunning = true
      console.log('Live2D model displayed successfully')
      return true
    } catch (err) {
      console.error('Live2D load error:', err)
      this.destroy()
      throw err
    }
  }

  focusForward() {
    if (!this.model) return
    
    const focusX = 0
    const focusY = 0.2
    const focusGlobal = new PIXI.Point()
    
    this.model.rotation = 0
    this.model.skew.set(0, 0)
    this.model.toGlobal(
      new PIXI.Point(
        this.model.width * focusX,
        -this.model.height * focusY,
      ),
      focusGlobal,
    )
    this.model.focus(focusGlobal.x, focusGlobal.y, true)
  }

  setMouthOpenness(value) {
    this.mouthOpenness = Math.max(0, Math.min(1, value))
    
    if (this.motionSync) {
      const amplitude = this.mouthOpenness * 0.3
      for (let i = 0; i < this.audioBuffer.length; i++) {
        this.audioBuffer[i] = (Math.random() * 2 - 1) * amplitude
      }
      
      this.motionSync.update({
        buffer: this.audioBuffer,
        sampleRate: 44100,
        inputSampleRate: 44100,
      })
    }
  }

  triggerBlink() {
    if (this.model && this.model.internalModel) {
      const coreModel = this.model.internalModel.coreModel
      if (coreModel) {
        try {
          coreModel.setParameterValueById('ParamEyeLOpen', 0)
          coreModel.setParameterValueById('ParamEyeROpen', 0)
          
          setTimeout(() => {
            if (coreModel) {
              coreModel.setParameterValueById('ParamEyeLOpen', 1)
              coreModel.setParameterValueById('ParamEyeROpen', 1)
            }
          }, 150)
        } catch (e) {}
      }
    }
  }

  destroy() {
    this.isRunning = false
    
    if (this.motionSync) {
      this.motionSync = null
    }
    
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

window.Live2DRenderer = Live2DRenderer
console.log('Live2DRenderer (bukechat version) loaded')
