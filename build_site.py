# Builds labels.js and index.html (English, US-only) from one table.
import json

GROUPS = [
  ("ai", "AI", [
    ("ai_community", "AI community", [("ai_meetups","AI meetups"),("ai_events","AI events"),("ai_qna","Q&A"),("ai_prompts","prompt sharing"),("ai_showcase","showcase"),("ai_beginners","beginners"),("ai_debate","discussion"),("ai_free","general")]),
    ("ai_tools", "AI tools", [("ai_chat","chat assistants"),("ai_apps","AI phone apps"),("ai_writing","writing"),("ai_translate","translation"),("ai_image","images"),("ai_video","video"),("ai_audio","voice & music")]),
    ("ai_jobs", "AI jobs", [("ai_dev","AI engineering"),("ai_data","data labeling"),("ai_prompt_work","prompt work"),("ai_content","content creation"),("ai_side","side hustles"),("ai_freelance","freelance"),("ai_parttime","part-time"),("ai_jobs_etc","all AI jobs")]),
    ("ai_market", "AI marketplace", [("ai_sell_prompts","prompts"),("ai_sell_art","AI art"),("ai_sell_music","AI music"),("ai_sell_templates","templates"),("ai_sell_ebooks","ebooks"),("ai_sell_courses","courses"),("ai_sell_gpu","computers / GPUs"),("ai_market_etc","everything else")]),
    ("ai_services", "AI services", [("ai_lessons","AI lessons"),("ai_web","website building"),("ai_video_prod","video production"),("ai_automation","automation"),("ai_translation_svc","AI translation"),("ai_consult","AI consulting")]),
    ("ai_news_group", "AI news", [("ai_news","AI news"),("ai_products","new products"),("ai_notice","site notices")]),
    ("learn_video", "learn by video", [("tutor_ai","AI tutors"),("tutor_english","English"),("tutor_spanish","Spanish"),("tutor_other","other languages"),("tutor_join","become a tutor")]),
  ]),
  ("life", "Everyday life", [
    ("money", "save & find money", [("unclaimed","unclaimed money"),("benefits","benefits finder"),("free_tax","free tax filing"),("eitc","EITC check"),("bill_help","help with bills"),("cut_bills","cut your bills")]),
    ("under10", "everything under $10", [("u10_amazon","Amazon under $10"),("u10_kitchen","kitchen & home"),("u10_beauty","beauty"),("u10_tech","phone & tech"),("u10_gifts","gifts"),("u10_local","local, under $10"),("u10_ebay","eBay under $10"),("u10_free","free stuff")]),
    ("community", "community", [("meetups","groups"),("events","events"),("church","churches"),("volunteer","volunteers"),("lost_found","lost & found"),("local_news","local news"),("pets","pets"),("free_board","general")]),
    ("local_food", "food & neighborhood", [("restaurants","restaurants"),("quick_eats","quick eats"),("grocery","grocery stores"),("bakeries","bakeries"),("pharmacies","pharmacies"),("gas_stations","gas stations"),("laundry","laundry & cleaners"),("medical_supplies","medical supplies")]),
    ("housing", "housing", [("rent","apartments / rent"),("roommates","rooms & shares"),("real_estate","homes for sale"),("commercial","office & commercial"),("short_term","short-term rentals"),("parking","parking"),("self_storage","self-storage"),("parking_storage","parking & storage")]),
    ("jobs", "jobs", [("office","office / admin"),("restaurant","food & hospitality"),("it_dev","software / IT"),("sales","sales"),("driving","driving & delivery"),("construction","construction & trades"),("parttime","part-time"),("employment_agencies","employment agencies"),("jobs_etc","all jobs")]),
    ("for_sale", "for sale", [("electronics","electronics"),("cell_phones","cell phone stores"),("furniture","furniture"),("cars","cars & trucks"),("car_dealers","car dealers"),("used_cars","used car dealers"),("used_goods","used goods stores"),("pawn_gold","pawn & gold"),("clothing","clothing"),("baby","baby & kids"),("sports","sporting goods"),("free_stuff","free stuff"),("sale_etc","everything else")]),
    ("services", "services", [("moving","moving"),("cleaning","cleaning"),("repair","home repair"),("appliance_repair","appliance repair"),("auto_repair","auto repair"),("tire_shops","tire shops"),("car_wash","oil & car wash"),("towing","towing"),("beauty","beauty salons"),("hair_salons","hair salons"),("barber_shops","barber shops"),("nail_salons","nail salons"),("lessons","lessons & tutoring"),("legal_tax","legal & tax")]),
    ("qen", "QEN coin", [("coin_info","about QEN"),("coin_notice","notices"),("coin_faq","FAQ")]),
  ]),
]
REGIONS = [("nyc","New York"),("la","Los Angeles"),("chi","Chicago"),("hou","Houston"),("phx","Phoenix"),("phl","Philadelphia"),("dal","Dallas"),("sd","San Diego"),("sf","SF Bay Area"),("sea","Seattle"),("atl","Atlanta"),("mia","Miami"),("bos","Boston"),("dc","Washington, DC"),("den","Denver"),("lv","Las Vegas"),("oc","Orange County"),("ie","Inland Empire")]

cats, groups = {}, {}
for band, _, secs in GROUPS:
    for g, gl, items in secs:
        groups[g] = {"label": gl, "band": band, "cats": [k for k, _ in items]}
        for k, l in items:
            cats[k] = {"label": l, "group": g}
UI = {"site": "QEN.US", "login": "log in", "signup": "sign up", "logout": "log out", "sir": "",
      "search": "search QEN.US", "region": "city"}
js = "// QEN.US labels — menu names shown on screen. Keys stay the same; only the labels change.\n"
js += "export const GROUPS = " + json.dumps(groups, indent=1) + ";\n"
js += "export const CATS = " + json.dumps(cats, indent=1) + ";\n"
js += "export const REGIONS = " + json.dumps(dict(REGIONS), indent=1) + ";\n"
js += "export const UI = " + json.dumps(UI, indent=1) + ";\n"
js += 'export const dateText = (d) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });\n'
open("labels.js", "w").write(js)

def sec(g, gl, items):
    lis = "\n".join(f'        <li><a href="links.html?cat={k}">{l}</a></li>' for k, l in items)
    if g == "qen":
        lis = lis.replace('href="links.html?cat=coin_info"', 'href="coin.html"')
        lis = lis.replace('href="links.html?cat=coin_notice"', 'href="coin.html#notices"')
        lis = lis.replace('href="links.html?cat=coin_faq"', 'href="id.html"')
    head = "coin.html" if g == "qen" else f"links.html?group={g}"
    return f'''      <section class="cat">
        <h3><a href="{head}">{gl}</a></h3>
        <ul>
{lis}
        </ul>
      </section>
'''
ai_html = "".join(sec(*s) for s in GROUPS[0][2])
life_html = "".join(sec(*s) for s in GROUPS[1][2])

def ext(n, u): return f'        <li><a href="{u}" target="_blank" rel="noopener noreferrer">{n}</a></li>'
ai_right = "\n".join(ext(n, u) for n, u in [("ChatGPT","https://chatgpt.com"),("Gemini","https://gemini.google.com"),("Claude","https://claude.ai"),("Perplexity","https://www.perplexity.ai"),("Canva","https://www.canva.com"),("CapCut","https://www.capcut.com"),("ElevenLabs","https://elevenlabs.io"),("Suno","https://suno.com")])
dirs = "\n".join(ext(n, u) for n, u in [("There's An AI For That","https://theresanaiforthat.com"),("FutureTools","https://www.futuretools.io"),("Futurepedia","https://www.futurepedia.io")])
cities = "\n".join(f'        <li><a href="index.html?region={k}" data-region="{k}">{l}</a></li>' for k, l in REGIONS)

html = open("index_template.html").read()
html = html.replace("{{AI_CATS}}", ai_html).replace("{{LIFE_CATS}}", life_html).replace("{{AI_RIGHT}}", ai_right).replace("{{DIRS}}", dirs).replace("{{CITIES}}", cities)
open("index.html", "w").write(html)
print(len(cats), "categories,", len(REGIONS), "cities")
