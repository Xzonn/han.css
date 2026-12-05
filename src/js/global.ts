import { createHan } from './han.js'
import { installDomReady } from './dom-ready.js'

const Han = createHan()
installDomReady(Han)

export default Han
