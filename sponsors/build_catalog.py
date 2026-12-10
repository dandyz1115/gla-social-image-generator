"""Publish the selected sponsorship product mockups and their thumbnails."""

import argparse
import hashlib
import json
from pathlib import Path
import shutil

from PIL import Image, ImageOps


HERE = Path(__file__).resolve().parent
PRODUCTS = (
    ('深圳2027/GLA深圳2027-茶歇赞助-含标展斜切版-中文-14A-3x3-20261201.png', 'GLA 深圳 2027 茶歇赞助含标展', '', '茶歇赞助商', '中文招商海报 · 3×3 标展与茶歇立牌效果示意'),
    ('深圳2027/GLA深圳2027-茶歇赞助-含标展斜切版-英文-14A-3x3-20261201.png', 'GLA 深圳 2027 茶歇赞助含标展', '', '茶歇赞助商', '英文招商海报 · 3×3 标展与茶歇立牌效果示意'),
    ("深圳2027/GLA深圳2027-万能转换头赞助-英文海报.png", "GLA 深圳 2027 万能转换头赞助", "", "万能转换头", "英文招商海报 · YOUR LOGO赞助位 · 含报名二维码"),
    ("深圳2027/GLA深圳2027-万能转换头赞助-中文海报.png", "GLA 深圳 2027 万能转换头赞助", "", "万能转换头", "中文招商海报 · YOUR LOGO赞助位 · 含报名二维码"),
    ("深圳2027/GLA深圳2027-订书机赞助-中文海报.png", "GLA 深圳 2027 订书机赞助", "", "订书机", "中文招商海报 · YOUR LOGO赞助位 · 含报名二维码"),
    ("深圳2027/GLA深圳2027-订书机赞助-英文海报.png", "GLA 深圳 2027 订书机赞助", "", "订书机", "英文招商海报 · YOUR LOGO赞助位 · 含报名二维码"),
    ("深圳2027/GLA深圳2027-大会护照手册赞助-中文海报.png", "GLA 深圳 2027 大会护照手册赞助", "", "大会护照手册", "中文招商海报 · YOUR LOGO赞助位 · 含报名二维码"),
    ("深圳2027/GLA深圳2027-大会护照手册赞助-英文海报.png", "GLA 深圳 2027 大会护照手册赞助", "", "大会护照手册", "英文招商海报 · YOUR LOGO赞助位 · 含报名二维码"),
    ('深圳2027/GLA深圳2027-演讲赞助-中文海报.png', 'GLA 深圳 2027 演讲赞助', '', '演讲赞助商', '中文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-演讲赞助-英文海报.png', 'GLA 深圳 2027 演讲赞助', '', '演讲赞助商', '英文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-Wi-Fi赞助-中文海报.png', 'GLA 深圳 2027 Wi-Fi赞助', '', 'Wi-Fi赞助商', '中文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-Wi-Fi赞助-英文海报.png', 'GLA 深圳 2027 Wi-Fi赞助', '', 'Wi-Fi赞助商', '英文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-资料宣传册赞助-中文海报.png', 'GLA 深圳 2027 资料宣传册赞助', '', '资料宣传册赞助商', '中文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-资料宣传册赞助-英文海报.png', 'GLA 深圳 2027 资料宣传册赞助', '', '资料宣传册赞助商', '英文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-一对一系统赞助-中文海报.png', 'GLA 深圳 2027 一对一系统赞助', '', '一对一系统赞助商', '中文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-一对一系统赞助-英文海报.png', 'GLA 深圳 2027 一对一系统赞助', '', '一对一系统赞助商', '英文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-广告牌赞助-中文海报.png', 'GLA 深圳 2027 广告牌赞助', '', '广告牌赞助商', '中文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-广告牌赞助-英文海报.png', 'GLA 深圳 2027 广告牌赞助', '', '广告牌赞助商', '英文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-吊旗赞助-中文海报.png', 'GLA 深圳 2027 吊旗赞助', '', '吊旗赞助商', '中文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-吊旗赞助-英文海报.png', 'GLA 深圳 2027 吊旗赞助', '', '吊旗赞助商', '英文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-深圳一日游赞助-中文海报.png', 'GLA 深圳 2027 深圳一日游赞助', '', '深圳一日游赞助商', '中文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-深圳一日游赞助-英文海报.png', 'GLA 深圳 2027 深圳一日游赞助', '', '深圳一日游赞助商', '英文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-GLA APP赞助-中文海报.png', 'GLA 深圳 2027 GLA APP赞助', '', 'GLA APP赞助商', '中文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-GLA APP赞助-英文海报.png', 'GLA 深圳 2027 GLA APP赞助', '', 'GLA APP赞助商', '英文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-行李吊牌赞助-中文海报.png', 'GLA 深圳 2027 行李吊牌赞助', '', '行李吊牌赞助商', '中文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-行李吊牌赞助-英文海报.png', 'GLA 深圳 2027 行李吊牌赞助', '', '行李吊牌赞助商', '英文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-大会线上相册赞助-中文海报.png', 'GLA 深圳 2027 大会线上相册赞助', '', '16届大会线上相册赞助商', '中文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-大会线上相册赞助-英文海报.png', 'GLA 深圳 2027 大会线上相册赞助', '', '16届大会线上相册赞助商', '英文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-大会指引牌赞助-中文海报.png', 'GLA 深圳 2027 大会指引牌赞助', '', '大会指引牌赞助商', '中文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-大会指引牌赞助-英文海报.png', 'GLA 深圳 2027 大会指引牌赞助', '', '大会指引牌赞助商', '英文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-女性论坛礼品赞助-中文海报.png', 'GLA 深圳 2027 女性论坛礼品赞助', '', '女性论坛礼品赞助商', '中文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-女性论坛礼品赞助-英文海报.png', 'GLA 深圳 2027 女性论坛礼品赞助', '', '女性论坛礼品赞助商', '英文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-主入口视频投放赞助-中文海报.png', 'GLA 深圳 2027 主入口视频投放赞助', '', '福田会展中心主入口视频投放赞助商', '中文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-主入口视频投放赞助-英文海报.png', 'GLA 深圳 2027 主入口视频投放赞助', '', '福田会展中心主入口视频投放赞助商', '英文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-拍立得相纸赞助-中文海报.png', 'GLA 深圳 2027 拍立得相纸赞助', '', '拍立得相纸赞助商', '中文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-拍立得相纸赞助-英文海报.png', 'GLA 深圳 2027 拍立得相纸赞助', '', '拍立得相纸赞助商', '英文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-总冠名赞助-中文海报.png', 'GLA 深圳 2027 总冠名赞助', '', '总冠名', '中文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-总冠名赞助-英文海报.png', 'GLA 深圳 2027 总冠名赞助', '', '总冠名', '英文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-协办单位合作-中文海报.png', 'GLA 深圳 2027 协办单位合作', '', '协办单位', '中文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-协办单位合作-英文海报.png', 'GLA 深圳 2027 协办单位合作', '', '协办单位', '英文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-战略合作伙伴-中文海报.png', 'GLA 深圳 2027 战略合作伙伴', '', '战略合作伙伴', '中文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-战略合作伙伴-英文海报.png', 'GLA 深圳 2027 战略合作伙伴', '', '战略合作伙伴', '英文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-支持单位合作-中文海报.png', 'GLA 深圳 2027 支持单位合作', '', '支持单位', '中文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-支持单位合作-英文海报.png', 'GLA 深圳 2027 支持单位合作', '', '支持单位', '英文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-欢迎晚宴冠名-中文海报.png', 'GLA 深圳 2027 欢迎晚宴冠名', '', '欢迎晚宴冠名', '中文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-欢迎晚宴冠名-英文海报.png', 'GLA 深圳 2027 欢迎晚宴冠名', '', '欢迎晚宴冠名', '英文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-鸡尾酒会冠名-中文海报.png', 'GLA 深圳 2027 鸡尾酒会冠名', '', '鸡尾酒会冠名', '中文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-鸡尾酒会冠名-英文海报.png', 'GLA 深圳 2027 鸡尾酒会冠名', '', '鸡尾酒会冠名', '英文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-酒水赞助-中文海报.png', 'GLA 深圳 2027 酒水赞助', '', '酒水赞助商', '中文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-酒水赞助-英文海报.png', 'GLA 深圳 2027 酒水赞助', '', '酒水赞助商', '英文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-自助午餐赞助-中文海报.png', 'GLA 深圳 2027 自助午餐赞助', '', '自助午餐赞助商', '中文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-自助午餐赞助-英文海报.png', 'GLA 深圳 2027 自助午餐赞助', '', '自助午餐赞助商', '英文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-欢迎晚宴桌号赞助-中文海报.png', 'GLA 深圳 2027 欢迎晚宴桌号赞助', '', '欢迎晚宴桌号赞助商', '中文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-欢迎晚宴桌号赞助-英文海报.png', 'GLA 深圳 2027 欢迎晚宴桌号赞助', '', '欢迎晚宴桌号赞助商', '英文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-室内打卡点赞助-中文海报.png', 'GLA 深圳 2027 室内打卡点赞助', '', '室内打卡点赞助商', '中文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-室内打卡点赞助-英文海报.png', 'GLA 深圳 2027 室内打卡点赞助', '', '室内打卡点赞助商', '英文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-茶歇赞助-中文海报.png', 'GLA 深圳 2027 茶歇赞助', '', '茶歇赞助商', '中文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-茶歇赞助-英文海报.png', 'GLA 深圳 2027 茶歇赞助', '', '茶歇赞助商', '英文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-鸡尾酒会桌号赞助-中文海报.png', 'GLA 深圳 2027 鸡尾酒会桌号赞助', '', '鸡尾酒会桌号赞助商', '中文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-鸡尾酒会桌号赞助-英文海报.png', 'GLA 深圳 2027 鸡尾酒会桌号赞助', '', '鸡尾酒会桌号赞助商', '英文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-无声视频赞助-中文海报.png', 'GLA 深圳 2027 无声视频赞助', '', '无声视频赞助商', '中文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-无声视频赞助-英文海报.png', 'GLA 深圳 2027 无声视频赞助', '', '无声视频赞助商', '英文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-晚宴抽奖礼品赞助-中文海报.png', 'GLA 深圳 2027 晚宴抽奖礼品赞助', '', '晚宴抽奖礼品赞助商', '中文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-晚宴抽奖礼品赞助-英文海报.png', 'GLA 深圳 2027 晚宴抽奖礼品赞助', '', '晚宴抽奖礼品赞助商', '英文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-矿泉水赞助-中文海报.png', 'GLA 深圳 2027 矿泉水赞助', '', '矿泉水', '中文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-矿泉水赞助-英文海报.png', 'GLA 深圳 2027 矿泉水赞助', '', '矿泉水', '英文招商海报 · YOUR LOGO赞助位 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-矿泉水赞助-斜切三图-中文海报-20261201-v5.png', 'GLA 深圳 2027 矿泉水赞助 四场景拼图版', '', '矿泉水', '中文拼图海报 · 四场景 · 原版式 · 含报名二维码'),
    ('深圳2027/GLA深圳2027-矿泉水赞助-斜切三图-英文海报-20261201-v5.png', 'GLA 深圳 2027 矿泉水赞助 四场景拼图版', '', '矿泉水', '英文拼图海报 · 四场景 · 原版式 · 含报名二维码'),
    ("Vanessa/TCL-白色迷你订书机-赞助效果图-2K.png", "TCL", "Vanessa", "订书机", "白色迷你款 · 展会场景"),
    ("Ivy/Marsa Shipping-纸张赞助效果图-2K.png", "Marsa Shipping", "Ivy", "纸张", "英文服务清单 · 双页平铺"),
    ("深圳2027/GLA深圳2027-大头贴相册-展会手持效果图.png", "GLA 深圳 2027 大头贴相册", "", "大头贴相册", "展会手持场景"),
    ("Matt/GLA深圳2027-大头贴相册-赞助总览-价格待议-中文.png", "GLA 深圳 2027 大头贴相册", "Matt", "大头贴相册", "中文总览 · 四款 · 价格待议"),
    ("深圳2027/GLA深圳2027-大头贴相册-赞助总览-价格待议.png", "GLA 深圳 2027 大头贴相册", "Matt", "大头贴相册", "英文总览 · 四款 · 价格待议"),
    ("深圳2027/GLA深圳2027-行李牌杯垫赞助总览-价格与权益待议.png", "GLA 深圳 2027 行李牌／杯垫", "", "行李牌", "中文总览 · 价格与赞助权益待议"),
    ("深圳2027/GLA深圳2027-行李牌杯垫赞助总览-价格与权益待议-英文.png", "GLA 深圳 2027 行李牌／杯垫", "", "行李牌", "英文总览 · 价格与赞助权益待议"),
    ("深圳2027/GLA深圳2027-白色行李牌-行李箱场景.png", "GLA 深圳 2027 行李牌", "", "行李牌", "白色圆形款 · 行李箱场景"),
    ("深圳2027/GLA深圳2027-白色行李牌-背包场景.png", "GLA 深圳 2027 行李牌", "", "行李牌", "白色圆形款 · 背包场景"),
    ("深圳2027/GLA深圳2027-白色行李牌-翻开细节.png", "GLA 深圳 2027 行李牌", "", "行李牌", "白色圆形款 · 翻开细节"),
    ("深圳2027/GLA深圳2027-吊旗-近景.png", "GLA 深圳 2027 吊旗", "", "吊旗", "展馆近景"),
    ("深圳2027/GLA深圳2027-吊旗-场馆远景.png", "GLA 深圳 2027 吊旗", "", "吊旗", "展馆远景"),
    ("Vanessa/eMove Global-白色迷你订书机-赞助效果图.png", "eMove Global", "Vanessa", "订书机", "白色迷你款"),
    ("一对一台卡-长桌面对面-通用版.png", "GLA 一对一台卡", "", "台卡", "长桌会谈"),
    ("参会证-人物佩戴效果图.png", "GLA 参会证", "", "参会证", "现场佩戴"),
)


def build(source):
    for folder in ("originals", "thumbs"):
        (HERE / folder).mkdir(exist_ok=True)

    entries = []
    for relative, title, owner, kind, variant in PRODUCTS:
        local = source / relative
        with local.open("rb") as original_file:
            digest = hashlib.file_digest(original_file, "sha256").hexdigest()[:20]
        original = f"originals/{digest}{local.suffix.lower()}"
        thumbnail = f"thumbs/{digest}.webp"
        shutil.copyfile(local, HERE / original)
        with Image.open(local) as image:
            preview = ImageOps.exif_transpose(image).convert("RGB")
            preview.thumbnail((760, 520))
            preview.save(HERE / thumbnail, "WEBP", quality=80)
        entries.append(dict(company=title, owner=owner, type=kind, size="", variant=variant,
                            filename=local.name, original=original, thumbnail=thumbnail))

    # Explicit public allowlist: never scan client archives for backdrop renders.
    backdrop_file = HERE / "published_backdrops.json"
    backdrops = json.loads(backdrop_file.read_text(encoding="utf-8")) if backdrop_file.exists() else []
    for entry in backdrops:
        for field, folder in (("original", "originals/"), ("thumbnail", "thumbs/")):
            path = Path(entry[field])
            if not entry[field].startswith(folder) or ".." in path.parts or not (HERE / path).is_file():
                raise ValueError(f"Missing or invalid published backdrop asset: {entry[field]}")

    # Preserve the original product mockups; publish current sale resources as
    # one card per project, using the approved product-specific bilingual posters.
    (HERE / "effect-catalog.json").write_text(json.dumps(backdrops + entries, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    inventory = json.loads((HERE / "availability.json").read_text())
    english = next(entry for entry in entries if "英文海报" in entry["filename"])
    chinese = next(entry for entry in entries if "中文海报" in entry["filename"])
    english_names = {'矿泉水赞助商': 'Mineral Water Sponsorship', '万能转换头赞助商': 'Universal Travel Adapter Sponsorship', '订书机赞助商': 'Stapler Sponsorship', '大会护照手册赞助商': 'Conference Passport Sponsorship', '演讲赞助商': 'Speaking Sponsorship', 'Wi-Fi赞助商': 'Wi-Fi Sponsorship', '资料宣传册赞助商': 'Promotional Brochure Sponsorship', '一对一系统赞助商': '1-on-1 System Sponsorship', '广告牌赞助商': 'Billboard Sponsorship', '吊旗赞助商': 'Hanging Banner Sponsorship', '深圳一日游赞助商': 'Shenzhen Day Tour Sponsorship', 'GLA APP赞助商': 'GLA App Sponsorship', '行李吊牌赞助商': 'Luggage Tag Sponsorship', '16届大会线上相册赞助商': 'Conference Online Album Sponsorship', '大会指引牌赞助商': 'Wayfinding Sign Sponsorship', '女性论坛礼品赞助商': 'W.I.L.L Club Forum Gift Sponsorship', '福田会展中心主入口视频投放赞助商': 'Main Entrance Video Advertising', '拍立得相纸赞助商': 'Instant Photo Paper Sponsorship', '总冠名': 'Title Sponsorship', '协办单位': 'Co-organizer', '战略合作伙伴': 'Strategic Partner', '支持单位': 'Supporting Organization', '欢迎晚宴冠名': 'Gala Dinner Title Sponsorship', '鸡尾酒会冠名': 'Cocktail Reception Title Sponsorship', '酒水赞助商': 'Beverage Sponsorship', '自助午餐赞助商': 'Buffet Lunch Sponsorship', '欢迎晚宴桌号赞助商': 'Gala Dinner Table Number Sponsorship', '室内打卡点赞助商': 'Indoor Photo Spot Sponsorship', '茶歇赞助商': 'Coffee Break Sponsorship', '鸡尾酒会桌号赞助商': 'Cocktail Reception Table Number Sponsorship', '无声视频赞助商': 'Silent Video Sponsorship', '晚宴抽奖礼品赞助商': 'Gala Lucky Draw Gift Sponsorship'}
    english_notes = {"资料宣传册赞助商": "Brochures in delegate backpacks / on opening ceremony tables", "广告牌赞助商": "3m × 5m", "吊旗赞助商": "Exclusive package available on request", "女性论坛礼品赞助商": "SHEO only"}
    overrides = json.loads((HERE / "poster_overrides.json").read_text())
    variant_path = HERE / 'poster_variants.json'
    variants = json.loads(variant_path.read_text()) if variant_path.exists() else []
    poster_filenames = {filename for pair in overrides.values() for filename in pair.values()}
    poster_filenames.update(filename for variant in variants for filename in variant['posters'].values())
    poster_assets = {entry["filename"]: entry for entry in entries if entry["filename"] in poster_filenames}
    legacy_entries = [entry for entry in entries if entry["filename"] not in poster_filenames]
    entries = [
        dict(chinese, company=item["name"], companyEn=english_names[item["name"]], type=item["name"], thumbnailEn=english["thumbnail"],
             variantEn="Available slots × " + str(item["quantity"]) + (" · " + english_notes[item["name"]] if item["name"] in english_notes else "") + " · Shared sample (pending replacement)",
             priority="首推赞助" if item["recommended"] else "其他待售",
             recommended=item["recommended"], quantity=item["quantity"],
             variant="待售名额 × " + str(item["quantity"]) + (" · " + item["note"] if item["note"] else "") + " · 统一海报示例（待替换）",
             originalEn=english["original"], filenameEn=english["filename"])
        for item in inventory["items"]
    ]

    for entry in entries:
        if entry["company"] not in overrides:
            continue
        pair = overrides[entry["company"]]
        zh, en = poster_assets[pair["zh"]], poster_assets[pair["en"]]
        entry.update(original=zh["original"], thumbnail=zh["thumbnail"], filename=zh["filename"],
                     originalEn=en["original"], thumbnailEn=en["thumbnail"], filenameEn=en["filename"],
                     posterIsPlaceholder=False)
        entry["variant"] = entry["variant"].replace("统一海报示例（待替换）", "中英文独立海报")
        entry["variantEn"] = entry["variantEn"].replace("Shared sample (pending replacement)", "Product-specific poster")
    # Extra poster versions share an existing product and its available slots.
    for variant in reversed(variants):
        base = next(entry for entry in entries if entry['company'] == variant['product'])
        zh = poster_assets[variant['posters']['zh']]
        en = poster_assets[variant['posters']['en']]
        extra = dict(base, company=variant['title'], companyEn=variant['titleEn'],
                     original=zh['original'], thumbnail=zh['thumbnail'], filename=zh['filename'],
                     originalEn=en['original'], thumbnailEn=en['thumbnail'], filenameEn=en['filename'],
                     variant='待售名额 × ' + str(base['quantity']) + ' · ' + variant['description'],
                     variantEn='Available slots × ' + str(base['quantity']) + ' · ' + variant['descriptionEn'],
                     variantOf=variant['product'], posterIsPlaceholder=False)
        entries.insert(0, extra)
    entries = backdrops + entries + legacy_entries
    (HERE / "catalog.json").write_text(json.dumps(entries, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    build(parser.parse_args().source.resolve(strict=True))
