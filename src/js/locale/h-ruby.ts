import { $ } from '../method.js'
import { TYPESET } from '../regex/typeset.js'

// 1. Simple ruby polyfill;
// 2. Inter-character polyfill for Zhuyin
function renderSimpleRuby( $ruby: Element ) {
  var frag = $.create( '!' )
  var clazz = $ruby.classList

  frag.appendChild( $.clone( $ruby ))

  $
  .tag( 'rt', frag.firstElementChild! )
  .forEach(function( $rt ) {
    var $rb = $.create( '!' )
    var airb = []
    var irb: Node | null = null

    // Consider the previous nodes the implied
    // ruby base
    do {
      irb = ( irb || $rt ).previousSibling
      if ( !irb || irb.nodeName.match( /((?:h\-)?r[ubt])/i ))  break

      $rb.insertBefore( $.clone( irb ), $rb.firstChild )
      airb.push( irb )
    } while ( !irb.nodeName.match( /((?:h\-)?r[ubt])/i ))

    // Create a real `<h-ru>` to append.
    const $ru = clazz.contains( 'zhuyin' ) ? createZhuyinRu( $rb, $rt ) : createNormalRu( $rb, $rt )

    // Replace the ruby text with the new `<h-ru>`,
    // and remove the original implied ruby base(s)
    try {
      $rt.parentNode!.replaceChild( $ru, $rt )
      airb.map( $.remove )
    } catch ( e ) {}
  })
  return createCustomRuby( frag )
}

function renderInterCharRuby( $ruby: Element ) {
  var frag = $.create( '!' )
  frag.appendChild( $.clone( $ruby ))

  $
  .tag( 'rt', frag.firstElementChild! )
  .forEach(function( $rt ) {
    var $rb = $.create( '!' )
    var airb = []
    var irb: Node | null = null

    // Consider the previous nodes the implied
    // ruby base
    do {
      irb = ( irb || $rt ).previousSibling
      if ( !irb || irb.nodeName.match( /((?:h\-)?r[ubt])/i ))  break

      $rb.insertBefore( $.clone( irb ), $rb.firstChild )
      airb.push( irb )
    } while ( !irb.nodeName.match( /((?:h\-)?r[ubt])/i ))

    const $zhuyin = $.create( 'rt' )
    $zhuyin.innerHTML = getZhuyinHTML( $rt )
    $rt.parentNode!.replaceChild( $zhuyin, $rt )
  })
  return frag.firstElementChild!
}

// 3. Complex ruby polyfill
// - Double-lined annotation;
// - Right-angled annotation.
function renderComplexRuby( $ruby: Element ) {
  var frag = $.create( '!' )
  var clazz = $ruby.classList

  frag.appendChild( $.clone( $ruby ))
  const $cloned = frag.firstElementChild!
  const $rb = $.tag( 'rb', $cloned )
  let $ru: Array<Element | undefined> = $rb
  const maxspan = $rb.length

  // First of all, deal with Zhuyin containers
  // individually
  //
  // Note that we only support one single Zhuyin
  // container in each complex ruby
  void function( $rtc: Element | null ) {
    if ( !$rtc )  return

    $ru = $
      .tag( 'rt', $rtc )
      .map(function( $rt, i ) {
        if ( !$rb[ i ] )  return
        var ret = createZhuyinRu( $rb[ i ], $rt )

        try {
          $rb[ i ].parentNode!.replaceChild( ret, $rb[ i ] )
        } catch ( e ) {}
        return ret
      })

    // Remove the container once it's useless
    $.remove( $rtc )
    $cloned.setAttribute( 'rightangle', 'true' )
  }( $cloned.querySelector( 'rtc.zhuyin' ))

  // Then, normal annotations other than Zhuyin
  $
  .qsa( 'rtc:not(.zhuyin)', $cloned )
  .forEach(function( $rtc, order ) {
    var ret
    ret = $
      .tag( 'rt', $rtc )
      .map(function( $rt, i ) {
        var rbspan = Number( $rt.getAttribute( 'rbspan' ) || 1 )
        var span = 0
        var aRb: Array<Element | undefined> = []
        var $rb: Element | undefined

        if ( rbspan > maxspan )  rbspan = maxspan

        do {
          try {
            $rb = $ru.shift()
            aRb.push( $rb )
          } catch (e) {}

          if ( typeof $rb === 'undefined' )  break
          span += Number( $rb.getAttribute( 'span' ) || 1 )
        } while ( rbspan > span )

        if ( rbspan < span ) {
          if ( aRb.length > 1 ) {
            console.error( 'An impossible `rbspan` value detected.', $ruby )
            return
          }
          aRb  = $.tag( 'rb', aRb[0]! )
          $ru  = aRb.slice( rbspan ).concat( $ru )
          aRb  = aRb.slice( 0, rbspan )
          span = rbspan
        }

        const ret = createNormalRu( aRb, $rt, {
          'class': clazz,
          span: span,
          order: order
        })

        try {
          aRb[0]!.parentNode!.replaceChild( ret, aRb.shift()! )
          aRb.forEach((base) => $.remove(base!))
        } catch (e) {}
        return ret
      })
    $ru = ret
    if ( order === 1 )  $cloned.setAttribute( 'doubleline', 'true' )

    // Remove the container once it's useless
    $.remove( $rtc )
  })
  return createCustomRuby( frag )
}

// Create a new fake `<h-ruby>` element so the
// style sheets will render it as a polyfill,
// which also helps to avoid the UA style.
function createCustomRuby( frag: DocumentFragment ) {
  var $ruby = frag.firstElementChild!
  var hruby = $.create( 'h-ruby' )

  hruby.innerHTML = $ruby.innerHTML
  $.setAttr( hruby, $ruby.attributes )
  hruby.normalize()
  return hruby
}

function simplifyRubyClass( elem: Element ) {
  var clazz = elem.classList

  if      ( clazz.contains( 'pinyin' ))        clazz.add( 'romanization' )
  else if ( clazz.contains( 'romanization' ))  clazz.add( 'annotation' )
  else if ( clazz.contains( 'mps' ))           clazz.add( 'zhuyin' )
  else if ( clazz.contains( 'rightangle' ))    clazz.add( 'complex' )
  return elem
}

/**
 * Create and return a new `<h-ru>` element
 * according to the given contents
 */
function createNormalRu( $rb: Node | Array<Element | undefined>, rubyText: Element, attr: Record<string, unknown> = {} ) {
  var $ru = $.create( 'h-ru' )
  var $rt = $.clone( rubyText )
  attr.annotation = 'true'

  if ( Array.isArray( $rb )) {
    $ru.innerHTML = $rb.map(function( rb ) {
      if ( typeof rb === 'undefined' )  return ''
      return rb.outerHTML 
    }).join('') + $rt.outerHTML
  } else {
    $ru.appendChild( $.clone( $rb ))
    $ru.appendChild( $rt )
  }

  $.setAttr( $ru, attr )
  return $ru
}

/**
 * Create and return a new `<h-ru>` element
 * in Zhuyin form
 */
function createZhuyinRu( rubyBase: Node, $rt: Element ) {
  var $rb = $.clone( rubyBase )

  // Create an element to return
  var $ru = $.create( 'h-ru' )
  $ru.setAttribute( 'zhuyin', 'true' )

  // - <h-ru zhuyin>
  // -   <rb><rb/>
  // -   <h-zhuyin>
  // -     <h-yin></h-yin>
  // -     <h-diao></h-diao>
  // -   </h-zhuyin>
  // - </h-ru>
  $ru.appendChild( $rb )
  $ru.innerHTML += getZhuyinHTML( $rt )
  return $ru
}

/**
 * Create a Zhuyin-form HTML string
 */
function getZhuyinHTML( rt: string | Element ) {
  // #### Explanation ####
  // * `zhuyin`: the entire phonetic annotation
  // * `yin`:    the plain pronunciation (w/out tone)
  // * `diao`:   the tone
  // * `len`:    the length of the plain pronunciation (`yin`)
  var zhuyin = typeof rt === 'string' ? rt : rt.textContent!
  var yin, diao, len

  yin  = zhuyin.replace( TYPESET.zhuyin.diao, '' )
  len  = yin ? yin.length : 0
  diao = zhuyin
    .replace( yin, '' )
    .replace( /[\u02C5]/g, '\u02C7' )
    .replace( /[\u030D]/g, '\u0358' )
  return len === 0 ? '' : '<h-zhuyin length="' + len + '" diao="' + diao + '"><h-yin>' + yin + '</h-yin><h-diao>' + diao + '</h-diao></h-zhuyin>'
}

/**
 * Normalize `ruby` elements
 */
export function createRuby(supportsInterCharacterRuby: boolean) {
  return {
    renderRuby(context: ParentNode, target = 'ruby') {
      const elements = $.qsa(target, context)
      $.qsa('rtc', context).concat(elements).forEach(simplifyRubyClass)

      for (const ruby of elements) {
        const classes = ruby.classList
        if (classes.contains('complex')) ruby.replaceWith(renderComplexRuby(ruby))
        else if (classes.contains('zhuyin')) {
          ruby.replaceWith(supportsInterCharacterRuby ? renderInterCharRuby(ruby) : renderSimpleRuby(ruby))
        }
      }
    },
    simplifyRubyClass,
    getZhuyinHTML,
    renderComplexRuby,
    renderSimpleRuby,
    renderInterCharRuby
  }
}
