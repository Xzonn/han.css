import type { HanFactory } from '../core.js'
import { $ } from '../method.js'
import { matches } from '../../lib/fibre.js/index.js'
import { TYPESET } from '../regex/typeset.js'

var HANGABLE_CLASS = 'bd-hangable'
var HANGABLE_AVOID = 'h-char.bd-hangable'
var HANGABLE_CS_HTML = '<h-cs hidden class="jinze-outer hangable-outer"> </h-cs>'

function detectSpaceFont() {
  var div = $.create( 'div' )
  var ret

  div.innerHTML = '<span>a b</span><span style="font-family: \'Han Space\'">a b</span>'
  document.body.appendChild( div )
  ret = (div.firstChild as HTMLElement).offsetWidth !== (div.lastChild as HTMLElement).offsetWidth
  $.remove( div )
  return ret
}

function insertHangableCS( $jinze: Element ) {
  var $cs = $jinze.nextSibling

  if ( $cs instanceof Element && matches( $cs, 'h-cs.jinze-outer' )) {
    $cs.classList.add( 'hangable-outer' )
  } else {
    $jinze.insertAdjacentHTML(
      'afterend',
      HANGABLE_CS_HTML
    )
  }
}

export function installHanging(Han: HanFactory) {
  Han.support['han-space'] = detectSpaceFont()
  Han.detectSpaceFont = detectSpaceFont
  Han.isSpaceFontLoaded = detectSpaceFont()

  Han.renderHanging = function( context = document ) {
    var finder  = Han.find( context )

    finder
    .avoid( 'textarea, code, kbd, samp, pre' )
    .avoid( HANGABLE_AVOID )
    .replace(
      TYPESET.jinze.hanging,
      function( portion ) {
        if ( /^[\x20\t\r\n\f]+$/.test( portion.text )) {
          return ''
        }

        var $elmt = portion.node.parentNode
        var $jinze, $new, $bd, biaodian


        if ( $jinze = $.parent( $elmt, 'h-jinze' )) {
          insertHangableCS( $jinze )
        }

        biaodian = portion.text.trim()

        $new = Han.createBDChar( biaodian )
        $new.innerHTML = '<h-inner>' + biaodian + '</h-inner>'
        $new.classList.add( HANGABLE_CLASS )

        $bd = $.parent( $elmt, 'h-char.biaodian' )

        return !$bd
          ? $new
          : (function() {
            $bd.classList.add( HANGABLE_CLASS )

            return matches( $elmt, 'h-inner, h-inner *' )
              ? biaodian
              : $new.firstChild!
          })()
      }
    )
    return finder
  }

  $.extend(Han.fn, {
    renderHanging() {
      const classes = this.condition.classList
      Han.isSpaceFontLoaded = detectSpaceFont()

      if (Han.isSpaceFontLoaded && classes.contains('no-han-space')) {
        classes.remove('no-han-space')
        classes.add('han-space')
      }

      Han.renderHanging(this.context)
      return this
    },

    revertHanging() {
      $.qsa('h-char.bd-hangable, h-cs.hangable-outer', this.context).forEach((element) => {
        element.classList.remove('bd-hangable', 'hangable-outer')
      })
      return this
    }
  })
}

