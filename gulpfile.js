const { spawn } = require('node:child_process')
const { readFileSync } = require('node:fs')
const { copyFile, readFile, writeFile } = require('node:fs/promises')
const { resolve } = require('node:path')
const { pathToFileURL } = require('node:url')
const { src, dest, task, series, parallel, watch } = require('gulp')
const cleanCss = require('gulp-clean-css')
const connect = require('gulp-connect')
const csscomb = require('gulp-csscomb')
const pug = require('gulp-pug')
const rename = require('gulp-rename')
const replace = require('gulp-replace')
const stylus = require('gulp-stylus')
const terser = require('gulp-terser')
const livescript = require('livescript')
const esbuild = require('esbuild')
const { version } = require('./package.json')

const banner = '/*! 漢字標準格式 v' + version + ' | MIT License | css.hanzi.co */\n' +
  '/*! Han.css: the CSS typography framework optimised for Hanzi */\n\n'
const cssBanner = '@charset "UTF-8";\n\n' + banner
const charset = /@charset\s(['"])UTF-8\1;\r?\n?/g
const cssMinifyOptions = { level: { 1: { specialComments: 0 } } }

async function buildBrowser() {
  await esbuild.build({
    entryPoints: ['src/js/global.ts'],
    outfile: 'dist/han.js',
    bundle: true,
    format: 'iife',
    globalName: 'Han',
    banner: { js: banner },
    footer: {
      js: 'Han = Han.default;\nif (typeof module === "object" && module.exports) module.exports = Han;'
    }
  })
  await Promise.all([
    copyFile('dist/han.js', 'test/han.js'),
    copyFile('dist/han.js', 'demo/han.js')
  ])
}

function buildEsm() {
  const license = readFileSync('LICENSE.md', 'utf8').trim()

  return esbuild.build({
    entryPoints: ['src/js/render-typography.mts'],
    outfile: 'dist/han.mjs',
    bundle: true,
    format: 'esm',
    banner: { js: `/*! Han.js v${version} | MIT License\n${license}\n*/` }
  })
}

function buildDeclarations() {
  return spawn(process.execPath, [require.resolve('typescript/bin/tsc')], { stdio: 'inherit' })
}

function minifyJs() {
  return src('dist/han.js')
    .pipe(terser({ format: { ascii_only: true } }))
    .pipe(replace(/^/, banner))
    .pipe(rename('han.min.js'))
    .pipe(dest('dist'))
    .pipe(dest('test'))
    .pipe(dest('demo'))
}

function buildCss() {
  return src('index.styl')
    .pipe(stylus())
    .pipe(replace(charset, ''))
    .pipe(replace(/@VERSION/g, 'v' + version))
    .pipe(replace(/^/, cssBanner))
    .pipe(csscomb())
    .pipe(rename('han.css'))
    .pipe(dest('dist'))
    .pipe(dest('demo'))
}

function minifyCss() {
  return src('dist/han.css')
    .pipe(cleanCss(cssMinifyOptions))
    .pipe(replace(charset, ''))
    .pipe(replace(/^/, cssBanner))
    .pipe(rename('han.min.css'))
    .pipe(dest('dist'))
    .pipe(dest('demo'))
}

function copyFonts() {
  return src('font/han*.{woff,otf}', { encoding: false })
    .pipe(dest('dist/font'))
    .pipe(dest('demo/font'))
}

function buildDemoCss() {
  return src('demo/*.styl')
    .pipe(stylus())
    .pipe(cleanCss(cssMinifyOptions))
    .pipe(dest('demo'))
}

function buildDemoHtml() {
  return src('demo/*.jade').pipe(pug()).pipe(dest('demo'))
}

async function compileLiveScript(filename) {
  return livescript.compile(await readFile(filename, 'utf8'), { filename })
}

async function buildDemoJs() {
  const filename = 'demo/test-commonjs.ls'
  await esbuild.build({
    stdin: { contents: await compileLiveScript(filename), sourcefile: filename, resolveDir: 'demo' },
    outfile: 'demo/test-commonjs.js',
    bundle: true,
    minify: true
  })
}

async function buildTestJs() {
  await writeFile('test/index.js', await compileLiveScript('test/index.ls'))
}

async function testApi() {
  const { chromium } = require('playwright')
  const browser = await chromium.launch()

  try {
    const page = await browser.newPage()
    await page.addInitScript(() => {
      document.addEventListener('DOMContentLoaded', () => {
        QUnit.done((result) => { window.hanTestResult = result })
      })
    })
    await page.goto(pathToFileURL(resolve('test/index.html')).href)
    await page.waitForFunction(() => window.hanTestResult !== undefined)
    const result = await page.evaluate(() => window.hanTestResult)

    if (result.failed) {
      const failed = await page.locator('#qunit-tests > li.fail > strong').allTextContents()
      throw new Error(result.failed + ' of ' + result.total + ' QUnit assertions failed\n' + failed.join('\n'))
    }

    console.log(result.passed + ' QUnit assertions passed')
  } finally {
    await browser.close()
  }
}

function copyNormalize() {
  return src('node_modules/normalize.css/normalize.css')
    .pipe(rename('normalize.styl'))
    .pipe(dest('src/styl/locale'))
    .pipe(rename('_normalize.scss'))
    .pipe(dest('src/sass/locale'))
}

const distCss = series(buildCss, minifyCss)
const distBrowser = series(buildBrowser, minifyJs)
const distEsm = parallel(buildEsm, buildDeclarations)
const distJs = parallel(distBrowser, distEsm)
const build = parallel(distCss, distJs)
const demoJs = parallel(buildDemoJs, buildTestJs)
const demo = series(build, parallel(demoJs, buildDemoCss, buildDemoHtml))

function watchFiles() {
  watch('src/styl/**/*', series(distCss, buildDemoCss))
  watch(['src/js/**/*.{ts,mts}', 'src/lib/fibre.js/**/*'], series(distJs, demoJs))
  watch('demo/*.styl', buildDemoCss)
  watch('demo/*.jade', buildDemoHtml)
  watch('demo/*.ls', buildDemoJs)
  watch('test/*.ls', buildTestJs)
}

function server(done) {
  connect.server({ port: 7777, livereload: true }, done)
}

task('dist:font', copyFonts)
task('dist:styl', buildCss)
task('dist:cssmin', distCss)
task('dist:css', distCss)
task('dist:browser', buildBrowser)
task('dist:uglify', distBrowser)
task('dist:esm', distEsm)
task('dist:js', distJs)
task('demo:styl', buildDemoCss)
task('demo:jade', buildDemoHtml)
task('demo:lsc', demoJs)
task('normalize.css', copyNormalize)
task('asset', copyFonts)
task('dep', copyNormalize)
task('build', build)
task('demo', demo)
task('watch', series(demo, watchFiles))
task('server', server)
task('dev', series(demo, parallel(watchFiles, server)))
task('test', series(parallel(buildBrowser, buildDeclarations, buildTestJs), testApi))
task('default', demo)
