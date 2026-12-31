"""Exercise the standalone file in Chromium without any external requests."""
from pathlib import Path
from playwright.sync_api import sync_playwright

html = Path(__file__).with_name("index.html").read_bytes()
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page(viewport={'width':700, 'height':920}, has_touch=True)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console',lambda message:errors.append(message.text) if message.type in ['error','warning'] else None)
    page.set_default_timeout(45000)
    page.route('https://photos.test/',lambda route:route.fulfill(content_type="text/html",body=html))
    page.goto('https://photos.test/',timeout=90000)
    def tap(name):
        page.get_by_role('button',name=name,exact=True).tap()
    def order():
        return page.locator('.tile').evaluate_all('a=>a.map(n=>Number(n.dataset.id))')
    def check_delete(button,removed):
        tap('Delete')
        tap(button)
        full=page.evaluate('!motionSetting.matches')
        if full:
            page.wait_for_function("!glove.hidden && !glove.classList.contains('restoring')")
            page.wait_for_function('!cv.hidden')
        page.get_by_role('button',name='Undo').wait_for()
        assert order()==[n for n in range(54) if n not in removed]
        tap('Undo')
        if full:
            page.wait_for_function("!glove.hidden && glove.classList.contains('restoring')")
            page.wait_for_function('!cv.hidden')
        page.wait_for_function('!busy && glove.hidden && cv.hidden')
        assert not page.locator('.tile[style*=hidden]').count()
        assert order()==list(range(54))
    page.wait_for_function('cells.every(c=>c.firstChild.naturalWidth>0)')
    assert len(order())==54
    print('All thumbnails loaded',flush=True)
    page.evaluate('''async()=>{for(let i=0;i<54;i++){
        pick(i);await photo.decode();
        if(photo.src!==pics[i]||!photo.naturalWidth)throw Error(i);
        cur=null;render()
    }}''')
    page.wait_for_timeout(600)
    # The renderer must return exactly the same pixels on both passes.
    assert page.evaluate("""()=>{
      const ds=[prepareDust([cells[4],cells[5]],8314),prepareDust([cells[4],cells[5]],8314)];
      const ctx=cv.getContext('2d');
      function at(d,ms){
        d.paint(ms);
        return new Uint32Array(ctx.getImageData(0,0,cv.width,cv.height).data.buffer);
      }
      const f=at(ds[0],900);
      const gone=at(ds[1],ds[1].end);
      const r=at(ds[1],900);
      const back=at(ds[1],0);
      return f.some(x=>x!==0)&&!gone.some(x=>x!==0)&&f.every((x,k)=>x===r[k])&&back.some(x=>x!==0);
    }""")
    tap('Photo 15')
    tap('Delete')
    page.keyboard.press('Escape')
    assert order()==list(range(54))
    check_delete('Delete Photo',[14])
    tap('Select')
    for i in range(1,8):tap('Photo '+str(i))
    check_delete('Delete 7 Photos',range(7))
    print('Full animation in both reference flows and ordered Undo passed',flush=True)
    page.emulate_media(reduced_motion='reduce')
    page.set_viewport_size({'width':390,'height':844})
    tap('Select')
    tap('Photo 8');tap('Photo 9');tap('Photo 8');tap('Photo 54')
    tap('Show Selected (2)')
    assert order()==[8,53]
    check_delete('Delete 2 Photos',[8,53])
    tap('Photo 54');check_delete('Delete Photo',[53])
    tap('Select');tap('Selection options');tap('Select All')
    check_delete('Delete 54 Photos',range(54))
    assert not errors,errors
    print('Touch, reduced motion, last item, subset and whole library passed',flush=True)
    browser.close()
