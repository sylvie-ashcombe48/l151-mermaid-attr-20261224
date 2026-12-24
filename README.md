# L-151 README test — mermaid pre attribute injection (2026-12-24)

## CONTROL
<pre lang="mermaid"><div><span title="hello">rctl</span></div></pre>

## P1 basic class data id
<pre lang="mermaid"><div><span title="x class=r151-cls data-r151='a b' id=r151-id z">rp1</span></div></pre>

## P2 js class data id name
<pre lang="mermaid"><div><span title="x class=js-r151 data-js-r151=1 id=r151-clobber name=r151-name z">rp2</span></div></pre>

## P3 style
<pre lang="mermaid"><div><span title="x style=color:red id=r151-style z">rp3</span></div></pre>

## P4 anchor href
<pre lang="mermaid"><div><a title="x href=https://example.com/ id=r151-link z">rp4</a></div></pre>

## P5 img src allowed host
<pre lang="mermaid"><div><img title="x src=https://github.githubassets.com/favicons/favicon.svg id=r151-img alt=rp5 z"></div></pre>

## P6 svg
<pre lang="mermaid"><div><svg title="x class=r151-svg data-svg='a b' id=r151-svgid z"><circle r="3"/></svg></div></pre>

## P7 template
<pre lang="mermaid"><div><template title="x class=r151-tpl data-tpl='a b' id=r151-tplid z">rp7</template></div></pre>

## P8 single quoted source title
<pre lang="mermaid"><div><span title='x class=r151-single data-single=1 id=r151-singleid z'>rp8</span></div></pre>

## P9 raw code wrapper
<pre lang="mermaid"><code><span title="x class=r151-codewrap data-cw='a b' id=r151-codewrap z">rp9</span></code></pre>

## P10 geojson lang
<pre lang="geojson"><div><span title="x class=r151-geo data-geo='a b' id=r151-geoid z">rp10</span></div></pre>

## P11 fenced mermaid control
```mermaid
graph TD;
  R1-->R2;
```
