import type { HanFactory } from '../core.js'
import { $ } from '../method.js'
import { TYPESET } from '../regex/typeset.js'
import { matches, type Portion } from '../../lib/fibre.js/index.js'

var JIYA_CLASS = 'bd-jiya'
var JIYA_AVOID = 'h-char.bd-jiya'
var CONSECUTIVE_CLASS = 'bd-consecutive'
var JIYA_CS_HTML = '<h-cs hidden class="jinze-outer jiya-outer"> </h-cs>'

function trimBDClass( clazz: string ) {
  return clazz.replace(
    /(biaodian|cjk|bd-jiya|bd-consecutive|bd-hangable)/gi, ''
  ).trim()
}

function charifyBiaodian( Han: HanFactory, portion: Portion ) {
  var biaodian = portion.text
  var $elmt = portion.node.parentNode
  var $bd = $.parent( $elmt, 'h-char.biaodian' )
  var $new = Han.createBDChar( biaodian )
  var $jinze

  $new.innerHTML = '<h-inner>' + biaodian + '</h-inner>'
  $new.classList.add( JIYA_CLASS )

  if ( $jinze = $.parent( $elmt, 'h-jinze' )) {
    insertJiyaCS( $jinze )
  }

  return !$bd
    ? $new
    : (function() {
      $bd.classList.add( JIYA_CLASS )

      return matches( $elmt, 'h-inner, h-inner *' )
        ? biaodian
        : $new.firstChild!
    })()
}

var prevBDType: string | undefined
var $$prevCS: Array<Node | null | undefined> | undefined

function locateConsecutiveBD( portion: Portion ) {
  var prev = prevBDType
  var $elmt = portion.node.parentNode
  var $bd = $.parent( $elmt, 'h-char.biaodian' )!
  var $jinze = $.parent( $bd, 'h-jinze' )
  var classList

  classList = $bd.classList

  if ( prev ) {
    $bd.setAttribute( 'prev', prev )
  }

  if ( $$prevCS && classList.contains( 'bd-open' )) {
    const lastCS = $$prevCS.pop() as Element
    lastCS.setAttribute( 'next', 'bd-open' )
  }

  $$prevCS = undefined

  if ( portion.isEnd ) {
    prevBDType = undefined
    classList.add( CONSECUTIVE_CLASS, 'end-portion' )
  } else {
    prevBDType = trimBDClass($bd.getAttribute( 'class' )!)
    classList.add( CONSECUTIVE_CLASS )
  }

  if ( $jinze ) {
    $$prevCS = locateCS( $jinze, {
      prev: prev,
      'class': trimBDClass($bd.getAttribute( 'class' )!)
    })
  }
  return portion.text
}

function insertJiyaCS( $jinze: Element ) {
  if (
    matches( $jinze, '.tou, .touwei' ) &&
    !matches( $jinze.previousSibling, 'h-cs.jiya-outer' )
  ) {
    $jinze.insertAdjacentHTML( 'beforebegin', JIYA_CS_HTML )
  }
  if (
    matches( $jinze, '.wei, .touwei' ) &&
    !matches( $jinze.nextSibling, 'h-cs.jiya-outer' )
  ) {
    $jinze.insertAdjacentHTML( 'afterend', JIYA_CS_HTML )
  }
}

function locateCS( $jinze: Element, attr: { prev?: string, class: string } ) {
  var $prev, $next

  if (matches( $jinze, '.tou, .touwei' )) {
    $prev = $jinze.previousSibling

    if ($prev instanceof Element && matches( $prev, 'h-cs' )) {
      $prev.className = 'jinze-outer jiya-outer'
      $prev.setAttribute( 'prev', String(attr.prev) )
    }
  }
  if (matches( $jinze, '.wei, .touwei' )) {
    $next = $jinze.nextSibling

    if ($next instanceof Element && matches( $next, 'h-cs' )) {
      $next.className = 'jinze-outer jiya-outer ' + attr[ 'class' ]
      $next.removeAttribute( 'prev' )
    }
  }
  return [ $prev, $next ]
}

export function installJiya(Han: HanFactory) {
  Han.renderJiya = function(context = document) {
    return Han.find(context)
      .avoid('textarea, code, kbd, samp, pre, h-cs')
      .avoid(JIYA_AVOID)
      .charify({
        avoid: false,
        biaodian: (portion) => charifyBiaodian(Han, portion)
      })
      .endAvoid()
      .avoid('textarea, code, kbd, samp, pre, h-cs')
      .replace(TYPESET.group.biaodian[0], locateConsecutiveBD)
      .replace(TYPESET.group.biaodian[1], locateConsecutiveBD)
  }

  $.extend(Han.fn, {
    renderJiya() {
      Han.renderJiya(this.context)
      return this
    },

    revertJiya() {
      $.qsa('h-char.bd-jiya, h-cs.jiya-outer', this.context).forEach((element) => {
        element.classList.remove('bd-jiya', 'jiya-outer')
      })
      return this
    }
  })
}
