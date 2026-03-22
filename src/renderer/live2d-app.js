/**
 * Live2D App - 使用完整的 Live2D SDK
 * 基于 bukeChat 的实现
 */

import * as PIXI from 'pixi.js'
import { Live2DModel } from 'pixi-live2d-display/cubism4'
import { MotionSync, getAudioContext } from 'live2d-motionsync'

window.PIXI = PIXI
window.__live2dGetAudioContext = getAudioContext

class Live2DApp {
  constructor(canvas) {
    this.canvas = canvas
    this.app = null
    this.model = null
    this.motionSync = null
    this.isRunning = false
    this.mouthOpenness = 0
  }

  async loadModel(modelUrl, motionsyncUrl) {
    console.log('Live2DApp.loadModel:', modelUrl)

    if (!window.Live2DCubismCore) {
      throw new Error('Live2DCubismCore not available')
    }

    this.destroy()

    const logicalW = this.canvas.width
    const logicalH = this.canvas.height
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    this.app = new PIXI.Application({
      view: this.canvas,
      width: logicalW,
      height: logicalH,
      resolution: dpr,
      autoDensity: true,
      backgroundAlpha: 0,
      antialias: true,
    })

    // autoDensity 会把 canvas 像素宽设为 logicalW*dpr，必须用 screen（逻辑/CSS 尺寸）做布局
    const viewW = this.app.screen.width
    const viewH = this.app.screen.height

    try {
      console.log('Loading Live2D model from:', modelUrl)

      this.model = await Live2DModel.from(modelUrl, {
        autoInteract: false,
      })

      console.log('Live2D model loaded:', this.model)

      const internal = this.model.internalModel
      if (!internal) {
        throw new Error('模型未就绪（缺少 internalModel）')
      }

      this.model.interactive = false
      this.model.rotation = 0
      this.model.skew.set(0, 0)

      this.model.anchor.set(0.5, 0.5)

      const scale = Math.min(
        (viewW * 0.88) / this.model.width,
        (viewH * 0.88) / this.model.height,
      )

      console.log('Model size:', this.model.width, 'x', this.model.height)
      console.log('View (logical):', viewW, 'x', viewH, 'canvas px:', this.canvas.width, 'x', this.canvas.height)
      console.log('Scale:', scale)

      this.model.scale.set(scale)
      this.model.position.set(viewW / 2, viewH * 0.5)

      this.app.stage.addChild(this.model)

      this.focusForward()

      this.motionSync = new MotionSync(internal)
      await this.motionSync.loadMotionSyncFromUrl(motionsyncUrl)
      console.log('MotionSync loaded')

      this.isRunning = true
      console.log('Live2D model displayed successfully')
      return true
    } catch (err) {
      console.error('Live2D load error:', err)
      this.destroy()
      throw err
    }
  }

  /**
   * 与 bukechat 一致：decodeAudioData → reset → play（音频由 MotionSync 接到 destination）
   */
  async playTtsWithLipSync(arrayBuffer) {
    if (!this.motionSync) {
      throw new Error('MotionSync not ready')
    }
    const ctx = getAudioContext()
    if (ctx.state === 'suspended') await ctx.resume()
    const copy =
      arrayBuffer instanceof ArrayBuffer
        ? arrayBuffer.slice(0)
        : arrayBuffer
    const audioBuffer = await ctx.decodeAudioData(copy)
    this.motionSync.reset()
    await this.motionSync.play(audioBuffer)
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

  /**
   * 浏览器 TTS 等无 PCM 场景：用标准嘴部参数近似（MotionSync.play 不适用时）
   */
  setMouthOpenness(value) {
    this.mouthOpenness = Math.max(0, Math.min(1, value))
    const coreModel = this.model?.internalModel?.coreModel
    if (!coreModel) return
    try {
      coreModel.setParameterValueById('ParamMouthOpen', this.mouthOpenness)
    } catch (e) {
      // 模型若无此参数则忽略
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
      try {
        this.motionSync.reset()
      } catch (e) {}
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

window.Live2DApp = Live2DApp
console.log('Live2DApp loaded')
