const fs = require('node:fs')
const path = require('node:path')
hexo.extend.generator.register('editor', function(locals) {
  const read = name => fs.readFileSync(path.join(hexo.base_dir,name),'utf8')
  const pages = [...locals.posts.toArray(), ...locals.pages.toArray()]
    .filter(p => /^(_posts\/[^/]+|about\/index|projects\/index)\.md$/.test(p.source) && p.published !== false)
    .map(p => ({path:'source/'+p.source,raw:read('source/'+p.source)}))
  const files = {
    'index.html':'editor/index.html','app.js':'editor/app.js','style.css':'editor/style.css',
    'markdown.js':'node_modules/marked/lib/marked.umd.js',
    'yaml.js':'node_modules/js-yaml/dist/js-yaml.min.js',
    'clean.js':'node_modules/dompurify/dist/purify.min.js'
  }
  return [...Object.entries(files).map(([file,src])=>({path:'admin/'+file,data:read(src)})),
    {path:'admin/library.json',data:JSON.stringify(pages)}]
})
