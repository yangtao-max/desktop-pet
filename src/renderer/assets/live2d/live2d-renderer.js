/**
 * Live2D 渲染器模块
 * 使用 pixi.js + pixi-live2d-display + live2d-motionsync
 */

import * as PIXI from 'https://cdn.skypack.dev/pixi.js@6.5.10'
import { Live2DModel } from 'https://cdn.skypack.dev/pixi-live2d-display@0.4.0/cubism4'
import { MotionSync } from 'https://cdn.skypack.dev/live2d-motionsync@0.0.4'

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
    if (!window.Live2DCubismCore) {
      throw new Error('Live2D Cubism Core 未加载')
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
      // 加载 Live2D 模型
      this.model = await Live2DModel.from(modelUrl, {
        autoInteract: false,
      })
      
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

      // 初始化 MotionSync
      const internal = this.model.internalModel
      if (!internal) throw new Error('模型未就绪')

      this.motionSync = new MotionSync(internal)
      await this.motionSync.loadMotionSyncFromUrl(motionsyncUrl)

      this.isRunning = true

      console.log('Live2D model loaded:', modelUrl)
      return true
    } catch (err) {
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
    
    // 更新音频缓冲区
    const amplitude = this.mouthOpenness * 0.3
    for (let i = 0; i < this.audioBuffer.length; i++) {
      this.audioBuffer[i] = (Math.random() * 2 - 1) * amplitude
    }
    
    // 更新 MotionSync
    if (this.motionSync) {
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
        } catch (e) {
          // 忽略错误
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
