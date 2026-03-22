/**
 * Live2D 渲染器 - 使用真正的 Live2D SDK
 * 通过 CDN 加载 pixi-live2d-display
 */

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
    
    // 等待依赖加载
    await this.waitForDeps()
    
    if (!window.PIXI) {
      throw new Error('PIXI not available')
    }
    if (!window.Live2DCubismCore) {
      throw new Error('Live2DCubismCore not available')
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
      // 使用 pixi-live2d-display 加载 Live2D 模型
      console.log('Loading Live2D model from:', modelUrl)
      
      // 注意：pixi-live2d-display 注册为 PIXI.Live2DModel
      const Live2DModel = PIXI.Live2DModel
      if (!Live2DModel) {
        throw new Error('PIXI.Live2DModel not available. Make sure pixi-live2d-display is loaded.')
      }
      
      this.model = await Live2DModel.from(modelUrl, {
        autoInteract: false,
      })
      
      console.log('Live2D model loaded:', this.model)
      
      this.model.interactive = false
      this.model.rotation = 0
      this.model.skew.set(0, 0)

      // 设置模型位置和缩放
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

      // 设置焦点（让角色看向前方）
      this.focusForward()

      // 尝试初始化 MotionSync（如果可用）
      try {
        if (window.MotionSync && this.model.internalModel) {
          this.motionSync = new window.MotionSync(this.model.internalModel)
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
  
  waitForDeps() {
    return new Promise((resolve, reject) => {
      let attempts = 0
      const maxAttempts = 100
      
      const check = () => {
        attempts++
        if (window.PIXI && window.Live2DCubismCore) {
          // 再等待一下确保 pixi-live2d-display 也加载完成
          if (PIXI.Live2DModel) {
            resolve()
          } else if (attempts >= maxAttempts) {
            reject(new Error('PIXI.Live2DModel not loaded after timeout'))
          } else {
            setTimeout(check, 100)
          }
        } else if (attempts >= maxAttempts) {
          reject(new Error('Dependencies not loaded after timeout'))
        } else {
          setTimeout(check, 100)
        }
      }
      check()
    })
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
    
    // 更新 MotionSync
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
    // Live2D 模型自带眨眼动画，可以通过参数触发
    if (this.model && this.model.internalModel) {
      const coreModel = this.model.internalModel.coreModel
      if (coreModel) {
        try {
          // 闭眼
          coreModel.setParameterValueById('ParamEyeLOpen', 0)
          coreModel.setParameterValueById('ParamEyeROpen', 0)
          
          // 150ms 后睁眼
          setTimeout(() => {
            if (coreModel) {
              coreModel.setParameterValueById('ParamEyeLOpen', 1)
              coreModel.setParameterValueById('ParamEyeROpen', 1)
            }
          }, 150)
        } catch (e) {
          // 参数可能不存在，忽略
        }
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

// 导出到全局
window.Live2DRenderer = Live2DRenderer
console.log('Live2DRenderer (full version) loaded')
