import type { HanFactory } from '../core.js'
import { $ } from '../method.js'
import type { Portion } from '../../lib/fibre.js/index.js'

var hws = '<<hws>>'

function sharingSameParent( $a: Node, $b: Node | null ) {
  return $a && $b && $a.parentNode === $b.parentNode
}

function properlyPlaceHWSBehind( $node: Text, text: string ) {
  var $elmt: Node = $node

  if (
    $.isElmt( $node.nextSibling ) ||
    sharingSameParent( $node, $node.nextSibling )
  ) {
    return text + hws
  } else {
    // One of the parental elements of the current text
    // node would definitely have a next sibling, since
    // it is of the first portion and not `isEnd`.
    while ( !$elmt.nextSibling ) {
      $elmt = $elmt.parentNode!
    }
    if ( $node !== $elmt ) {
      ($elmt as Element).insertAdjacentHTML( 'afterend', '<h-hws hidden> </h-hws>' )
    }
  }
  return text
}

function firstStepLabel( portion: Portion, mat: RegExpExecArray ) {
  return portion.isEnd && portion.index === 0
    ? mat[1] + hws + mat[2]
    : portion.index === 0
    ? properlyPlaceHWSBehind( portion.node, portion.text )
    : portion.text
}

var last$hwsIdx: number | undefined

function apostrophe( portion: Portion ) {
  var $elmt = portion.node.parentElement

  if ( portion.index === 0 ) {
    last$hwsIdx = portion.endIndexInNode-2
  }

  if (
    $elmt?.nodeName.toLowerCase() === 'h-hws' && (
    portion.index === 1 || portion.indexInMatch === last$hwsIdx
  )) {
    $elmt.classList.add( 'quote-inner' )
  }
  return portion.text
}

function curveQuote( portion: Portion ) {
  var $elmt = portion.node.parentElement

  if ( $elmt?.nodeName.toLowerCase() === 'h-hws' ) {
    $elmt.classList.add( 'quote-outer' )
  }
  return portion.text
}

export function installHws(Han: HanFactory) {
  const hwsElement = $.create('h-hws')
  hwsElement.setAttribute('hidden', '')
  hwsElement.textContent = ' '

  Han.renderHWS = function(context = document, strict = false) {
    // Elements to be filtered according to the
    // HWS rendering mode.
    var AVOID = strict
    ? 'textarea, code, kbd, samp, pre'
    : 'textarea'

    const mode = strict ? 'strict' : 'base'
    var finder = Han.find( context )

    finder
    .avoid( AVOID )

    // Basic situations:
    // - 字a => 字<hws/>a
    // - A字 => A<hws/>字
    .replace( Han.TYPESET.hws[ mode ][0], firstStepLabel )
    .replace( Han.TYPESET.hws[ mode ][1], firstStepLabel )

    // Convert text nodes `<hws/>` into real element nodes:
    .replace( new RegExp( '(' + hws + ')+', 'g' ), (portion) => portion.index === 0 ? $.clone(hwsElement) : '' )

    // Deal with:
    // - '<hws/>字<hws/>' => '字'
    // - "<hws/>字<hws/>" => "字"
    .replace( /([\'"])\s(.+?)\s\1/g, apostrophe )

    // Deal with:
    // - <hws/>“字”<hws/>
    // - <hws/>‘字’<hws/>
    .replace( /\s[‘“]/g, curveQuote )
    .replace( /[’”]\s/g, curveQuote )
    .normalize()

    // Return the finder instance for future usage
    return finder
  }

  $.extend(Han.fn, {
    renderHWS(strict?: boolean) {
      Han.renderHWS(this.context, strict)
      return this
    },

    revertHWS() {
      $.qsa('h-hws', this.context).forEach((space) => $.remove(space))
      this.HWS = []
      return this
    }
  })
}
