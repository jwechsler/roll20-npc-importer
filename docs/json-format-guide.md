# NPC JSON Format Guide

This guide explains how to format JSON for importing NPCs into Roll20 using the NPC Importer.

## Overview

The importer accepts flexible JSON with only one required field: `name`. All other fields are optional and will use sensible defaults if omitted.

## Quick Start

### Minimal NPC

```json
{
  "name": "Goblin"
}
```

This creates a character named "Goblin" with default stats (AC 10, HP 1, all abilities 10).

### Basic NPC

```json
{
  "name": "Goblin",
  "basic_info": {
    "size": "Small",
    "type": "humanoid (goblinoid)",
    "cr": "1/4"
  },
  "defenses": {
    "ac": 15,
    "hp": 7
  },
  "abilities": {
    "str": 8, "dex": 14, "con": 10,
    "int": 10, "wis": 8, "cha": 8
  }
}
```

---

## Complete Field Reference

### Top-Level Structure

```json
{
  "name": "Required - NPC Name",
  "basic_info": { },
  "defenses": { },
  "abilities": { },
  "saves": { },
  "skills": { },
  "movement": { },
  "senses": { },
  "languages": "",
  "traits": [ ],
  "actions": [ ],
  "bonus_actions": [ ],
  "reactions": [ ],
  "legendary": { },
  "spellcasting": { },
  "bio": ""
}
```

---

## Field Details

### name (Required)

The NPC's name. This is the only required field.

```json
{
  "name": "Ancient Red Dragon"
}
```

---

### basic_info

Basic creature information.

| Field | Type | Description | Example |
|-------|------|-------------|---------|
| `size` | string | Creature size | `"Medium"`, `"Large"`, `"Huge"` |
| `type` | string | Creature type with subtypes | `"humanoid (elf)"`, `"dragon"` |
| `alignment` | string | Alignment | `"lawful evil"`, `"unaligned"` |
| `cr` | string or number | Challenge Rating | `"1/4"`, `"5"`, `0.5` |
| `xp` | number | XP value (auto-calculated from CR if omitted) | `1800` |
| `proficiency_bonus` | string or number | Prof bonus (auto-calculated from CR if omitted) | `"+3"`, `3` |

```json
"basic_info": {
  "size": "Large",
  "type": "dragon",
  "alignment": "chaotic evil",
  "cr": "10"
}
```

**CR Flexibility**: The parser accepts multiple formats:
- Fractions as strings: `"1/8"`, `"1/4"`, `"1/2"`
- Decimals: `0.125`, `0.25`, `0.5`
- Whole numbers: `5`, `"5"`

---

### defenses

Armor Class, Hit Points, and damage/condition immunities.

| Field | Type | Description |
|-------|------|-------------|
| `ac` | number or object | Armor Class |
| `hp` | number or object | Hit Points |
| `damage_vulnerabilities` | string | Comma-separated damage types |
| `damage_resistances` | string | Comma-separated damage types |
| `damage_immunities` | string | Comma-separated damage types |
| `condition_immunities` | string | Comma-separated conditions |

#### AC Formats

Simple:
```json
"ac": 15
```

With armor type:
```json
"ac": {
  "value": 18,
  "notes": "plate armor, shield"
}
```

#### HP Formats

Simple:
```json
"hp": 52
```

With hit dice formula:
```json
"hp": {
  "average": 52,
  "formula": "8d8+16"
}
```

#### Complete Example

```json
"defenses": {
  "ac": { "value": 17, "notes": "natural armor" },
  "hp": { "average": 178, "formula": "17d10+85" },
  "damage_resistances": "bludgeoning, piercing, slashing from nonmagical attacks",
  "damage_immunities": "fire, poison",
  "condition_immunities": "frightened, poisoned"
}
```

---

### abilities

The six ability scores. Defaults to 10 for any omitted ability.

```json
"abilities": {
  "str": 16,
  "dex": 12,
  "con": 14,
  "int": 8,
  "wis": 10,
  "cha": 14
}
```

**Flexibility**: Accepts lowercase (`str`), uppercase (`STR`), or capitalized (`Str`).

---

### saves

Saving throw bonuses. Only list saves the creature is proficient in.

```json
"saves": {
  "dex": "+5",
  "con": "+8",
  "wis": "+4"
}
```

**Flexibility**: Accepts `"+5"`, `"5"`, or `5`.

---

### skills

Skill bonuses. Only list skills the creature is proficient in.

```json
"skills": {
  "perception": "+8",
  "stealth": "+5",
  "intimidation": "+6"
}
```

**Flexibility**:
- Bonus format: `"+5"`, `"5"`, or `5`
- Skill names: case-insensitive, spaces optional (`"Animal Handling"` or `"animalhandling"`)

---

### movement

Movement speeds. Defaults to `"30 ft."` walk speed if omitted.

#### Simple Format

```json
"movement": {
  "walk": "30 ft."
}
```

#### Multiple Speeds

```json
"movement": {
  "walk": "40 ft.",
  "fly": "80 ft.",
  "swim": "40 ft.",
  "climb": "30 ft.",
  "burrow": "20 ft.",
  "hover": true
}
```

**Flexibility**: Accepts `"30 ft."`, `"30"`, or `30` (adds "ft." automatically).

Setting `"hover": true` appends "(hover)" to the fly speed.

---

### senses

Special senses and passive Perception.

```json
"senses": {
  "darkvision": "60 ft.",
  "blindsight": "30 ft.",
  "tremorsense": "60 ft.",
  "truesight": "120 ft.",
  "passive_perception": 14
}
```

**Flexibility**: Distance accepts `"60 ft."`, `"60"`, or `60`.

---

### languages

Comma-separated list of languages.

```json
"languages": "Common, Draconic, Infernal"
```

---

### traits

Array of passive abilities and features.

```json
"traits": [
  {
    "name": "Keen Senses",
    "desc": "The creature has advantage on Wisdom (Perception) checks that rely on sight, hearing, or smell."
  },
  {
    "name": "Pack Tactics",
    "desc": "The creature has advantage on attack rolls against a creature if at least one of the creature's allies is within 5 feet of the target and the ally isn't incapacitated."
  },
  {
    "name": "Legendary Resistance (3/Day)",
    "desc": "If the creature fails a saving throw, it can choose to succeed instead."
  }
]
```

---

### actions

Array of actions the creature can take.

#### Simple Action (No Attack)

```json
{
  "name": "Multiattack",
  "desc": "The dragon makes three attacks: one with its bite and two with its claws."
}
```

#### Melee Weapon Attack

```json
{
  "name": "Longsword",
  "desc": "Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 7 (1d8 + 3) slashing damage.",
  "attack": {
    "type": "Melee",
    "to_hit": "+5",
    "reach": "5 ft.",
    "target": "one target",
    "damage": "1d8+3 slashing"
  }
}
```

#### Ranged Weapon Attack

```json
{
  "name": "Longbow",
  "desc": "Ranged Weapon Attack: +6 to hit, range 150/600 ft., one target. Hit: 8 (1d8 + 4) piercing damage.",
  "attack": {
    "type": "Ranged",
    "to_hit": "+6",
    "range": "150/600 ft.",
    "target": "one target",
    "damage": "1d8+4 piercing"
  }
}
```

#### Attack with Secondary Damage

```json
{
  "name": "Bite",
  "desc": "Melee Weapon Attack: +10 to hit, reach 10 ft., one target. Hit: 17 (2d10 + 6) piercing damage plus 7 (2d6) fire damage.",
  "attack": {
    "type": "Melee",
    "to_hit": "+10",
    "reach": "10 ft.",
    "target": "one target",
    "damage": "2d10+6 piercing",
    "damage_2": "2d6 fire"
  }
}
```

#### Saving Throw Attack (Breath Weapon, etc.)

```json
{
  "name": "Fire Breath",
  "recharge": "5-6",
  "desc": "The dragon exhales fire in a 30-foot cone. Each creature must make a DC 17 Dexterity saving throw, taking 56 (16d6) fire damage on a failed save, or half on a success.",
  "attack": {
    "damage": "16d6 fire",
    "save": {
      "dc": 17,
      "ability": "Dexterity",
      "effect": "half damage on success"
    }
  }
}
```

#### Attack Object Fields

| Field | Type | Description |
|-------|------|-------------|
| `type` | string | `"Melee"`, `"Ranged"`, or `"Both"` |
| `to_hit` | string/number | Attack bonus |
| `reach` | string | Melee reach (e.g., `"5 ft."`, `"10 ft."`) |
| `range` | string | Ranged range (e.g., `"30/120 ft."`) |
| `target` | string | Target description |
| `damage` | string | Primary damage (e.g., `"2d6+4 slashing"`) |
| `damage_2` | string | Secondary damage |
| `save.dc` | number | Save DC |
| `save.ability` | string | Save ability |
| `save.effect` | string | Effect on save |

---

### bonus_actions

Same format as `actions`.

```json
"bonus_actions": [
  {
    "name": "Nimble Escape",
    "desc": "The goblin takes the Disengage or Hide action."
  }
]
```

---

### reactions

Same format as `actions`.

```json
"reactions": [
  {
    "name": "Parry",
    "desc": "The creature adds 3 to its AC against one melee attack that would hit it. To do so, the creature must see the attacker and be wielding a melee weapon."
  },
  {
    "name": "Uncanny Dodge",
    "desc": "When an attacker the creature can see hits it with an attack, it can use its reaction to halve the attack's damage."
  }
]
```

---

### legendary

Legendary actions for powerful creatures.

```json
"legendary": {
  "count": 3,
  "description": "The dragon can take 3 legendary actions, choosing from the options below. Only one option can be used at a time and only at the end of another creature's turn. The dragon regains spent legendary actions at the start of its turn.",
  "actions": [
    {
      "name": "Detect",
      "desc": "The dragon makes a Wisdom (Perception) check.",
      "cost": 1
    },
    {
      "name": "Tail Attack",
      "desc": "The dragon makes a tail attack.",
      "cost": 1
    },
    {
      "name": "Wing Attack",
      "desc": "The dragon beats its wings. Each creature within 10 feet must succeed on a DC 19 Dexterity save or take 13 (2d6 + 6) bludgeoning damage and be knocked prone. The dragon can then fly up to half its flying speed.",
      "cost": 2
    }
  ]
}
```

| Field | Type | Description |
|-------|------|-------------|
| `count` | number | Number of legendary actions per round (default: 3) |
| `description` | string | Explanatory text |
| `actions` | array | Array of legendary action objects |
| `actions[].cost` | number | How many legendary actions this costs (default: 1) |

---

### spellcasting

Spellcasting information for caster NPCs.

```json
"spellcasting": {
  "ability": "Intelligence",
  "caster_level": 9,
  "spell_save_dc": 14,
  "spell_attack": "+6",
  "slots": {
    "1": 4,
    "2": 3,
    "3": 3,
    "4": 3,
    "5": 1
  },
  "spells": {
    "cantrips": ["fire bolt", "light", "mage hand", "prestidigitation"],
    "1": ["detect magic", "mage armor", "magic missile", "shield"],
    "2": ["misty step", "suggestion"],
    "3": ["counterspell", "fireball", "fly"],
    "4": ["greater invisibility", "ice storm"],
    "5": ["cone of cold"]
  }
}
```

#### Innate Spellcasting

```json
"spellcasting": {
  "ability": "Charisma",
  "spell_save_dc": 15,
  "innate": {
    "at_will": ["detect magic", "disguise self"],
    "per_day_3": ["charm person", "sleep"],
    "per_day_2": ["plane shift"],
    "per_day_1": ["dominate person"]
  }
}
```

| Field | Type | Description |
|-------|------|-------------|
| `ability` | string | `"Intelligence"`, `"Wisdom"`, or `"Charisma"` |
| `caster_level` | number | Spellcaster level |
| `spell_save_dc` | number | Spell save DC |
| `spell_attack` | string/number | Spell attack bonus |
| `slots` | object | Spell slots by level (`"1"` through `"9"`) |
| `spells` | object | Spells known by level |
| `innate` | object | Innate spellcasting (at_will, per_day_3, etc.) |

**Note**: Spells are stored as text. For full Roll20 spell functionality, drag spells from the Compendium after import.

---

### bio

Lore, description, or notes about the creature.

```json
"bio": "Goblins are small, black-hearted humanoids that lair in despoiled dungeons and other dismal settings. Individually weak, they gather in large numbers to torment other creatures."
```

---

## Complete Examples

### Simple Melee NPC

```json
{
  "name": "Bandit",
  "basic_info": {
    "size": "Medium",
    "type": "humanoid (any race)",
    "alignment": "any non-lawful",
    "cr": "1/8"
  },
  "defenses": {
    "ac": { "value": 12, "notes": "leather armor" },
    "hp": { "average": 11, "formula": "2d8+2" }
  },
  "abilities": { "str": 11, "dex": 12, "con": 12, "int": 10, "wis": 10, "cha": 10 },
  "movement": { "walk": "30 ft." },
  "languages": "any one language (usually Common)",
  "actions": [
    {
      "name": "Scimitar",
      "attack": { "type": "Melee", "to_hit": "+3", "reach": "5 ft.", "damage": "1d6+1 slashing" }
    },
    {
      "name": "Light Crossbow",
      "attack": { "type": "Ranged", "to_hit": "+3", "range": "80/320 ft.", "damage": "1d8+1 piercing" }
    }
  ]
}
```

### Boss Monster with Legendary Actions

```json
{
  "name": "Vampire Lord",
  "basic_info": {
    "size": "Medium",
    "type": "undead (shapechanger)",
    "alignment": "lawful evil",
    "cr": "15"
  },
  "defenses": {
    "ac": { "value": 16, "notes": "natural armor" },
    "hp": { "average": 144, "formula": "17d8+68" },
    "damage_resistances": "necrotic; bludgeoning, piercing, slashing from nonmagical attacks",
    "condition_immunities": "charmed"
  },
  "abilities": { "str": 18, "dex": 18, "con": 18, "int": 17, "wis": 15, "cha": 18 },
  "saves": { "dex": "+9", "wis": "+7", "cha": "+9" },
  "skills": { "perception": "+7", "stealth": "+9" },
  "movement": { "walk": "30 ft.", "climb": "30 ft." },
  "senses": { "darkvision": "120 ft.", "passive_perception": 17 },
  "languages": "the languages it knew in life",
  "traits": [
    { "name": "Legendary Resistance (3/Day)", "desc": "If the vampire fails a saving throw, it can choose to succeed instead." },
    { "name": "Regeneration", "desc": "The vampire regains 20 hit points at the start of its turn if it has at least 1 hit point and isn't in sunlight or running water." }
  ],
  "actions": [
    { "name": "Multiattack", "desc": "The vampire makes two attacks, only one of which can be a bite attack." },
    {
      "name": "Unarmed Strike",
      "attack": { "type": "Melee", "to_hit": "+9", "reach": "5 ft.", "damage": "1d8+4 bludgeoning" }
    },
    {
      "name": "Bite",
      "attack": { "type": "Melee", "to_hit": "+9", "reach": "5 ft.", "damage": "1d6+4 piercing", "damage_2": "3d6 necrotic" }
    }
  ],
  "legendary": {
    "count": 3,
    "actions": [
      { "name": "Move", "desc": "The vampire moves up to its speed without provoking opportunity attacks.", "cost": 1 },
      { "name": "Unarmed Strike", "desc": "The vampire makes one unarmed strike.", "cost": 1 },
      { "name": "Bite", "desc": "The vampire makes one bite attack.", "cost": 2 }
    ]
  }
}
```

---

## Tips for Claude-Generated JSON

When asking Claude to generate NPC JSON:

1. **Be specific about CR** - This determines XP, proficiency bonus, and expected stats
2. **Describe the creature's role** - Melee bruiser, ranged attacker, spellcaster, etc.
3. **Mention special abilities** - Legendary actions, spellcasting, breath weapons, etc.
4. **Reference existing monsters** - "Like a goblin but tougher" gives Claude a baseline

### Example Prompt

> Create a CR 5 NPC JSON for a corrupted treant. It should have:
> - High strength and constitution, low dexterity
> - Resistance to bludgeoning and piercing
> - A slam attack and a rock throw
> - A special "Corrupting Roots" action that forces a Constitution save

---

## Validation

Before importing, you can validate your JSON at:
- [JSONLint](https://jsonlint.com/)
- [JSON Formatter](https://jsonformatter.curiousconcept.com/)

Common issues:
- Missing commas between fields
- Trailing commas after the last item in arrays/objects
- Unescaped quotes in strings (use `\"` inside strings)
- Using single quotes instead of double quotes
