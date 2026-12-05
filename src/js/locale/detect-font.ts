import { $ } from '../method.js'

export function writeOnCanvas( text: string, font: string ) {
  var canvas = $.create( 'canvas' )

  canvas.width = 50
  canvas.height = 20
  canvas.style.display = 'none'

  document.body.appendChild( canvas )

  const context = canvas.getContext( '2d' )!
  context.textBaseline = 'top'
  context.font = '15px ' + font + ', sans-serif'
  context.fillStyle = 'black'
  context.strokeStyle = 'black'
  context.fillText( text, 0, 0 )

  return {
    node: canvas,
    context: context,
    remove: function() {
      $.remove( canvas )
    }
  }
}

export function compareCanvases( treat: ReturnType<typeof writeOnCanvas>, control: ReturnType<typeof writeOnCanvas> ) {
  var ret: boolean | undefined
  var a = treat.context
  var b = control.context

  try {
    for ( var j = 1; j <= 20; j++ ) {
      for ( var i = 1; i <= 50; i++ ) {
        if (
          typeof ret === 'undefined' &&
          a.getImageData(i, j, 1, 1).data[3] !== b.getImageData(i, j, 1, 1).data[3]
        ) {
          ret = false
          break
        } else if ( typeof ret === 'boolean' ) {
          break
        }

        if ( i === 50 && j === 20 && typeof ret === 'undefined' ) {
          ret = true
        }
      }
    }

    // Remove and clean from memory
    treat.remove()
    control.remove()
    return ret === true
  } catch (e) {}
  return false
}

export function detectFont( treat: string, control = 'sans-serif', text = '辭Q' ) {
  const controlCanvas = writeOnCanvas(text, control)
  const testCanvas = writeOnCanvas(text, treat)
  return !compareCanvases(testCanvas, controlCanvas)
}
