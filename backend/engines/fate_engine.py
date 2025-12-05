from datetime import datetime
from typing import Dict, Any, List, Optional
from lunar_python import Lunar, Solar

class FateEngine:
    """
    YuanPals 核心命理引擎
    """

    GAN_WUXING = {
        "甲": "木", "乙": "木", "丙": "火", "丁": "火", "戊": "土", "己": "土", 
        "庚": "金", "辛": "金", "壬": "水", "癸": "水"
    }
    
    GENERATING_CYCLE = {
        "木": "火", "火": "土", "土": "金", "金": "水", "水": "木"
    }
    
    RESOURCE_ELEMENT = {
        "木": "水", "火": "木", "土": "火", "金": "土", "水": "金"
    }

    ZHI_HIDDEN = {
        "子": {"癸": 8},
        "丑": {"己": 5, "癸": 2, "辛": 1},
        "寅": {"甲": 5, "丙": 2, "戊": 1},
        "卯": {"乙": 8},
        "辰": {"戊": 5, "乙": 2, "癸": 1},
        "巳": {"丙": 5, "戊": 2, "庚": 1},
        "午": {"丁": 5, "己": 3},
        "未": {"己": 5, "丁": 2, "乙": 1},
        "申": {"庚": 5, "壬": 2, "戊": 1},
        "酉": {"辛": 8},
        "戌": {"戊": 5, "辛": 2, "丁": 1},
        "亥": {"壬": 5, "甲": 3}
    }

    def __init__(self) -> None:
        pass

    def calculate_bazi(self, birth_date: datetime) -> Dict[str, Any]:
        """计算单人八字与五行能量"""
        solar = Solar.fromYmdHms(
            birth_date.year, birth_date.month, birth_date.day, 
            birth_date.hour, birth_date.minute, birth_date.second
        )
        lunar = solar.getLunar()
        bazi = lunar.getEightChar()

        year_gan, year_zhi = str(bazi.getYearGan()), str(bazi.getYearZhi())
        month_gan, month_zhi = str(bazi.getMonthGan()), str(bazi.getMonthZhi())
        day_gan, day_zhi = str(bazi.getDayGan()), str(bazi.getDayZhi())
        time_gan, time_zhi = str(bazi.getTimeGan()), str(bazi.getTimeZhi())

        gans = [year_gan, month_gan, day_gan, time_gan]
        zhis = [year_zhi, month_zhi, day_zhi, time_zhi]

        scores: Dict[str, int] = {"金": 0, "木": 0, "水": 0, "火": 0, "土": 0}

        for gan in gans:
            wx = self.GAN_WUXING.get(gan)
            if wx: scores[wx] += 5

        calc_zhis = zhis + [month_zhi] 
        for zhi in calc_zhis:
            hidden_map = self.ZHI_HIDDEN.get(zhi, {})
            for raw_gan, score in hidden_map.items():
                hidden_gan = str(raw_gan)
                wx = self.GAN_WUXING.get(hidden_gan)
                if wx: scores[wx] += score

        me = day_gan
        me_element = self.GAN_WUXING.get(me, "木")
        
        same_score = scores.get(me_element, 0)
        resource_element = self.RESOURCE_ELEMENT.get(me_element, "")
        resource_score = scores.get(resource_element, 0)
        
        is_strong = (same_score + resource_score) >= 25 

        sorted_scores = sorted(scores.items(), key=lambda x: x[1], reverse=True)
        dominant_element = sorted_scores[0][0]
        missing_elements = [k for k, v in scores.items() if v == 0]
        
        strength_text = "身强" if is_strong else "身弱"
        summary = f"日主{me}({me_element})，{strength_text}。五行{dominant_element}最旺。"

        return {
            "bazi": {
                "year": f"{year_gan}{year_zhi}",
                "month": f"{month_gan}{month_zhi}",
                "day": f"{day_gan}{day_zhi}",
                "time": f"{time_gan}{time_zhi}",
                "dayGan": me, 
                "dayZhi": day_zhi
            },
            "me_element": me_element,
            "scores": scores,
            "is_strong": is_strong,
            "dominant": dominant_element,
            "missing": missing_elements,
            "summary": summary
        }

    def calculate_bond(self, user_dt: datetime, role_dt: datetime) -> Dict[str, Any]:
        user_fate = self.calculate_bazi(user_dt)
        role_fate = self.calculate_bazi(role_dt)

        user_me = str(user_fate['me_element'])
        role_me = str(role_fate['me_element'])
        
        user_missing = user_fate['missing']
        role_dominant = role_fate['dominant']

        is_complementary = role_dominant in user_missing
        
        relation_type = "平等"
        summary = ""
        
        if self.GENERATING_CYCLE.get(user_me) == role_me:
            relation_type = "付出" 
            summary = "你是TA的守护者，你的能量在滋养着TA的成长。"
        elif self.GENERATING_CYCLE.get(role_me) == user_me:
            relation_type = "被宠" 
            summary = "TA是你的避风港，天生倾向于包容和照顾你。"
        elif user_me == role_me:
            relation_type = "共鸣" 
            summary = "你们灵魂同频，如镜中倒影，最能理解彼此的孤独。"
        else:
            relation_type = "羁绊"
            summary = "相爱相杀的宿命，在碰撞中让彼此变得更完整。"

        bond_title = ""
        if is_complementary:
            bond_title = "天造地设 (Soulmate)"
            summary += " 且TA最强的能量正是你所缺失的，这是完美的互补。"
        elif relation_type == "被宠":
            bond_title = "温柔守护 (Guardian)"
        elif relation_type == "共鸣":
            bond_title = "灵魂双生 (Twin Flame)"
        else:
            bond_title = "宿命纠缠 (Fated Bond)"

        return {
            "userBazi": user_fate['bazi'],
            "roleBazi": role_fate['bazi'],
            "relationType": relation_type,
            "isComplementary": is_complementary,
            "card": {
                "title": "星缘卡",
                "bondName": bond_title,
                "userElement": user_me,
                "roleElement": role_me,
                "summary": summary,
                "rarity": "SR" if is_complementary else "R"
            }
        }

    # ✅ 新增：计算今日命理天气
    def calculate_daily_fate(self) -> Dict[str, str]:
        """
        计算今日的五行气场 (Daily Weather)
        """
        now = datetime.now()
        fate = self.calculate_bazi(now)
        
        dominant = fate['dominant'] # 今日最旺五行
        
        # 简单的天气话术映射
        advice_map = {
            "火": "今日火旺，热情高涨，宜行动，忌冲动。",
            "水": "今日水旺，思维敏捷，宜沉思，忌沉沦。",
            "木": "今日木旺，生机勃勃，宜学习，忌固执。",
            "金": "今日金旺，决断力强，宜斩断乱麻，忌争吵。",
            "土": "今日土旺，气场稳重，宜规划，忌拖延。"
        }
        
        return {
            "element": dominant,
            "advice": advice_map.get(dominant, "今日气场平和，宜修身养性。")
        }

fate_engine = FateEngine()