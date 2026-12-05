import { $ } from '../method.js'
import { detectFont } from './detect-font.js'

export function detectSupport() {

  var PREFIX = 'Webkit Moz ms'.split(' ')
  const { body, documentElement: root } = document

  // Create an element for feature detecting
  // (in `testCSSProp`)
  var elem = $.create( 'h-test' )

  function testCSSProp( prop: string ) {
    var ucProp = prop.charAt(0).toUpperCase() + prop.slice(1)
    var allProp = ( prop + ' ' + PREFIX.join( ucProp + ' ' ) + ucProp ).split(' ')
    var ret

    allProp.forEach(function( prop ) {
      if ( typeof elem.style[prop as keyof CSSStyleDeclaration] === 'string' ) {
        ret = true
      }
    })
    return ret || false
  }

  function injectElementWithStyle( rule: string, callback: (node: HTMLElement, rule: string) => void ) {
    var fakeBody = body || $.create( 'body' )
    var div = $.create( 'div' )
    var container = body ? div : fakeBody
    var style, docOverflow = root.style.overflow

    style = [ '<style>', rule, '</style>' ].join('')

    container.innerHTML += style
    fakeBody.appendChild( div )

    if ( !body ) {
      fakeBody.style.background = ''
      fakeBody.style.overflow = 'hidden'
      docOverflow = root.style.overflow

      root.style.overflow = 'hidden'
      root.appendChild( fakeBody )
    }

    // Callback
    callback( container, rule )

    // Remove the injected scope
    $.remove( container )
    if ( !body ) {
      root.style.overflow = docOverflow
    }
  }

  function getStyle( elem: Element, prop: string ) {
    var ret

    if ( window.getComputedStyle ) {
      ret = window.getComputedStyle( elem, null ).getPropertyValue( prop )
    }
    return ret
  }

  return {
    columnwidth: testCSSProp( 'columnWidth' ),

    fontface: (function() {
      var ret

      injectElementWithStyle(
        '@font-face { font-family: font; src: url("//"); }',
        function( node, rule ) {
          var style = node.querySelector( 'style' )!
          var sheet = style.sheet
          var cssText = sheet ?
            sheet.cssRules[0]?.cssText || '' : ''

          ret = /src/i.test( cssText ) &&
            cssText.indexOf( rule.split(' ')[0] ) === 0
        }
      )

      return ret
    })(),

    ruby: (function() {
      var ruby = $.create( 'ruby' )
      var rt = $.create( 'rt' )
      var rp = $.create( 'rp' )
      var ret

      ruby.appendChild( rp )
      ruby.appendChild( rt )
      root.appendChild( ruby )

      // Browsers that support ruby hide the `<rp>` via `display: none`
      ret = (
        getStyle( rp, 'display' ) === 'none' ||
        // but in IE, `<rp>` has `display: inline`, so the test needs other conditions:
        getStyle( ruby, 'display' ) === 'ruby' &&
        getStyle( rt, 'display' ) === 'ruby-text'
      ) ? true : false

      // Remove and clean from memory
      root.removeChild( ruby )
      return ret
    })(),

    'ruby-display': (function() {
      var div = $.create( 'div' )

      div.innerHTML = '<h-test-a style="display: ruby;"></h-test-a><h-test-b style="display: ruby-text-container;"></h-test-b>'
      return div.querySelector<HTMLElement>( 'h-test-a' )!.style.display === 'ruby' &&
        div.querySelector<HTMLElement>( 'h-test-b' )!.style.display === 'ruby-text-container'
    })(),

    'ruby-interchar': (function() {
      var IC = 'inter-character'
      var div = $.create( 'div' )
      div.innerHTML = '<h-test style="-moz-ruby-position:' + IC + ';-ms-ruby-position:' + IC + ';-webkit-ruby-position:' + IC + ';ruby-position:' + IC + ';"></h-test>'
      const css = div.querySelector<HTMLElement>( 'h-test' )!.style
      return ['rubyPosition', 'WebkitRubyPosition', 'MozRubyPosition', 'msRubyPosition']
        .some((property) => css[property as keyof CSSStyleDeclaration] === IC)
    })(),

    textemphasis: testCSSProp( 'textEmphasis' ),

    // Address feature support test for `unicode-range` via
    // detecting whether it's Arial (supported) or
    // Times New Roman (not supported).
    unicoderange: (function() {
      var ret

      injectElementWithStyle(
        '@font-face{font-family:test-for-unicode-range;src:local(Arial),local("Droid Sans")}@font-face{font-family:test-for-unicode-range;src:local("Times New Roman"),local(Times),local("Droid Serif");unicode-range:U+270C}',
        function() {
          ret = !detectFont(
            'test-for-unicode-range', // treatment group
            'Arial, "Droid Sans"',    // control group
            'Q'                       // ASCII characters only
          )
        }
      )
      return ret
    })(),

    writingmode: testCSSProp( 'writingMode' )
  }
}
