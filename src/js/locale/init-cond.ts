export function initCond(support: Record<string, boolean | undefined>, target = document.documentElement) {
  var ret = ''
  var clazz

  for ( var feature in support ) {
    clazz = ( support[ feature ] ? '' : 'no-' ) + feature

    target.classList.add( clazz )
    ret += clazz + ' '
  }
  return ret
}
