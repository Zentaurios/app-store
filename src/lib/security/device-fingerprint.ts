// ===========================================
// ENHANCED DEVICE FINGERPRINTING SYSTEM
// ===========================================

export class DeviceFingerprint {
  private static fingerprint: string | null = null

  /**
   * Generate comprehensive device fingerprint
   */
  static async generateFingerprint(): Promise<string> {
    if (this.fingerprint) return this.fingerprint

    try {
      const components = await Promise.all([
        this.getScreenInfo(),
        this.getTimezoneInfo(),
        this.getLanguageInfo(),
        this.getWebGLInfo(),
        this.getCanvasFingerprint(),
        this.getAudioFingerprint(),
        this.getFontList(),
        this.getHardwareConcurrency(),
        this.getConnectionInfo(),
        this.getWebRTCFingerprint()
      ])

      const fingerprintData = components.join('|')
      this.fingerprint = await this.hashFingerprint(fingerprintData)
      
      console.log('🔍 Device fingerprint generated:', this.fingerprint.substring(0, 8) + '...')
      return this.fingerprint
    } catch (error) {
      console.warn('Device fingerprinting failed, using fallback:', error)
      this.fingerprint = await this.getFallbackFingerprint()
      return this.fingerprint
    }
  }

  private static getScreenInfo(): string {
    return `${screen.width}x${screen.height}x${screen.colorDepth}x${screen.pixelDepth}`
  }

  private static getTimezoneInfo(): string {
    return `${Intl.DateTimeFormat().resolvedOptions().timeZone}|${new Date().getTimezoneOffset()}`
  }

  private static getLanguageInfo(): string {
    return `${navigator.language}|${navigator.languages.join(',')}`
  }

  private static async getWebGLInfo(): Promise<string> {
    try {
      const canvas = document.createElement('canvas')
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl')
      if (!gl) return 'no-webgl'

      const renderer = gl.getParameter(gl.RENDERER)
      const vendor = gl.getParameter(gl.VENDOR)
      return `${vendor}|${renderer}`
    } catch {
      return 'webgl-error'
    }
  }

  private static async getCanvasFingerprint(): Promise<string> {
    try {
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      if (!ctx) return 'no-canvas'

      // Draw unique pattern
      ctx.textBaseline = 'top'
      ctx.font = '14px Arial'
      ctx.fillText('Base App Store 🚀', 2, 2)
      ctx.fillStyle = 'rgba(102, 204, 0, 0.7)'
      ctx.fillRect(100, 5, 80, 20)

      return canvas.toDataURL().substring(0, 100)
    } catch {
      return 'canvas-error'
    }
  }

  private static async getAudioFingerprint(): Promise<string> {
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
      const oscillator = audioContext.createOscillator()
      const analyser = audioContext.createAnalyser()
      
      oscillator.type = 'triangle'
      oscillator.frequency.value = 1000
      oscillator.connect(analyser)
      
      const frequencyData = new Uint8Array(analyser.frequencyBinCount)
      analyser.getByteFrequencyData(frequencyData)
      
      await audioContext.close()
      return Array.from(frequencyData.slice(0, 10)).join(',')
    } catch {
      return 'audio-error'
    }
  }

  private static async getFontList(): Promise<string> {
    const fonts = [
      'Arial', 'Helvetica', 'Times New Roman', 'Courier New', 'Verdana',
      'Georgia', 'Palatino', 'Garamond', 'Bookman', 'Comic Sans MS',
      'Trebuchet MS', 'Arial Black', 'Impact'
    ]

    const availableFonts = fonts.filter(font => this.isFontAvailable(font))
    return availableFonts.join(',')
  }

  private static isFontAvailable(font: string): boolean {
    const testString = 'mmmmmmmmmmlli'
    const testSize = '72px'
    const baseline = 'Arial'

    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    if (!ctx) return false

    ctx.font = testSize + ' ' + baseline
    const baselineWidth = ctx.measureText(testString).width

    ctx.font = testSize + ' ' + font + ', ' + baseline
    const fontWidth = ctx.measureText(testString).width

    return fontWidth !== baselineWidth
  }

  private static getHardwareConcurrency(): string {
    return navigator.hardwareConcurrency?.toString() || 'unknown'
  }

  private static getConnectionInfo(): string {
    const connection = (navigator as any).connection || (navigator as any).mozConnection || (navigator as any).webkitConnection
    if (!connection) return 'no-connection-api'
    
    return `${connection.effectiveType || 'unknown'}|${connection.downlink || 'unknown'}`
  }

  private static async getWebRTCFingerprint(): Promise<string> {
    try {
      return new Promise((resolve) => {
        const pc = new RTCPeerConnection({ iceServers: [] })
        
        pc.createDataChannel('')
        pc.createOffer()
          .then(offer => pc.setLocalDescription(offer))
          .catch(() => resolve('webrtc-error'))

        pc.onicecandidate = (ice) => {
          if (ice.candidate) {
            const candidate = ice.candidate.candidate
            const match = candidate.match(/(\d+\.\d+\.\d+\.\d+)/)
            if (match) {
              pc.close()
              resolve(match[1])
            }
          }
        }

        setTimeout(() => {
          pc.close()
          resolve('webrtc-timeout')
        }, 1000)
      })
    } catch {
      return 'webrtc-error'
    }
  }

  private static async hashFingerprint(data: string): Promise<string> {
    const encoder = new TextEncoder()
    const dataBuffer = encoder.encode(data)
    const hashBuffer = await crypto.subtle.digest('SHA-256', dataBuffer)
    const hashArray = Array.from(new Uint8Array(hashBuffer))
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
  }

  private static async getFallbackFingerprint(): Promise<string> {
    const fallbackData = [
      navigator.userAgent,
      screen.width + 'x' + screen.height,
      new Date().getTimezoneOffset(),
      navigator.language
    ].join('|')

    return this.hashFingerprint(fallbackData)
  }

  /**
   * Store fingerprint for security validation
   */
  static async storeFingerprint(userId: string, fingerprint: string) {
    try {
      localStorage.setItem(`device_fp_${userId}`, fingerprint)
      return true
    } catch {
      return false
    }
  }

  /**
   * Validate stored fingerprint (for detecting device changes)
   */
  static async validateStoredFingerprint(userId: string): Promise<boolean> {
    try {
      const stored = localStorage.getItem(`device_fp_${userId}`)
      if (!stored) return false

      const current = await this.generateFingerprint()
      return stored === current
    } catch {
      return false
    }
  }
}