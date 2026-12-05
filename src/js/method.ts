import { matches } from '../lib/fibre.js/index.js'

function create(name: '!'): DocumentFragment
function create(name: '', text: string): Text
function create<K extends keyof HTMLElementTagNameMap>(name: K, className?: string): HTMLElementTagNameMap[K]
function create(name: string, className?: string): HTMLElement
function create(name: string, value?: string) {
  if (name === '!') return document.createDocumentFragment()
  if (name === '') return document.createTextNode(value ?? '')
  const element = document.createElement(name)
  if (value) element.className = value
  return element
}

export const $ = {
  /**
   * Query selectors which return arrays of the resulted
   * node lists.
   */
  id: function( selector: string, $context?: Document ) {
    return ( $context || document ).getElementById( selector )
  },

  tag: function( selector: string, $context?: Document | Element | null ) {
    return Array.from(($context || document).getElementsByTagName(selector))
  },

  qs: function( selector: string, $context?: ParentNode | null ) {
    return ( $context || document ).querySelector( selector )
  },

  qsa: function( selector: string, $context?: ParentNode | null ) {
    return Array.from(($context || document).querySelectorAll(selector))
  },

  parent: function( node: Node | null | undefined, selector: string ): Element | undefined {
    while (node) {
      if (node instanceof Element && matches(node, selector)) return node
      if (node === document.documentElement) break
      node = node.parentNode
    }
  },

  /**
   * Create a document fragment, a text node with text
   * or an element with/without classes.
   */
  create,

  /**
   * Clone a DOM node (text, element or fragment) deeply
   * or childlessly.
   */
  clone: function<T extends Node>( $node: T, deep = true ) {
    return $node.cloneNode(deep) as T
  },

  /**
   * Remove a node (text, element or fragment).
   */
  remove: function<T extends Node>( $node: T ) {
    return $node.parentNode!.removeChild( $node )
  },

  /**
   * Set attributes all in once with an object.
   */
  setAttr: function( target: Element, attr: NamedNodeMap | Record<string, unknown> ) {
    if (attr instanceof NamedNodeMap) {
      Array.from(attr).forEach(({ name, value }) => target.setAttribute(name, value))
    } else {
      for (const [name, value] of Object.entries(attr)) {
        if (value !== undefined) target.setAttribute(name, String(value))
      }
    }
    return target
  },

  /**
   * Indicate whether or not the given node is an
   * element.
   */
  isElmt: function( $node: Node | null ): $node is Element {
    return $node?.nodeType === Node.ELEMENT_NODE
  },

  /**
   * Indicate whether or not the given node should
   * be ignored (`<wbr>` or comments).
   */
  isIgnorable: function( $node: Node | null ) {
    if ( !$node )  return false

    return (
      $node.nodeName === 'WBR' ||
      $node.nodeType === Node.COMMENT_NODE
    )
  },

  /**
   * Convert array-like objects into real arrays.
   */
  makeArray: function<T>( object: ArrayLike<T> ) {
    return Array.from(object)
  },

  /**
   * Extend target with an object.
   */
  extend: function<T extends object, U extends object>( target: T, object: U & ThisType<T> ) {
    return Object.assign(target, object)
  }
}
