import { WebGLRenderer } from 'three'

// Exercise the real rendering backend without creating a scene or mounting a canvas.
export function checkWebGL() {
  const renderer = new WebGLRenderer()
  try {
    return renderer.getContext() instanceof WebGL2RenderingContext
  } finally {
    renderer.dispose()
  }
}
