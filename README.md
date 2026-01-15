# Roll20 NPC JSON Importer for D&D 5e 2024

A Roll20 Mod Script that imports NPC data from Claude-generated JSON into D&D 5e 2024 character sheets.

## Requirements

- Roll20 Pro subscription (required for Mod Scripts)
- API Sandbox set to **Experimental** (required for 2024/Beacon sheets)

## Installation

1. In your Roll20 game, go to **Settings** (gear icon) > **Mod (API) Scripts**
2. Create a new script and paste the contents of `main.js`
3. **Important**: Set the API Sandbox Version to **Experimental** (not Default)
4. Click **Save Script** and restart the API sandbox

## Usage

### Importing an NPC

1. Create a blank **NPC character** in Roll20 (must exist first)
2. Open the character and paste your NPC JSON into the **GM Notes** section
3. Save and close the character
4. In chat, type: `!import2024npc beacon|CharacterName`
5. Reopen the character sheet to see the imported data

### Commands

| Command | Description |
|---------|-------------|
| `!import2024npc help` | Show help message |
| `!import2024npc beacon\|Name` | Import NPC data to existing character |
| `!import2024npc test` | Run a basic parsing test |
| `!import2024npc check\|Name` | Check character attributes |
| `!import2024npc integrants\|Name` | Show store integrants |
| `!import2024npc dump\|Name` | Dump all attributes to console |

## JSON Format

The importer accepts flexible JSON. Only `name` is required; all other fields are optional.

### Minimal Example

```json
{"name": "Goblin"}
```

### Full Example

```json
{
  "name": "Goblin Boss",
  "basic_info": {
    "size": "Small",
    "type": "humanoid (goblinoid)",
    "alignment": "neutral evil",
    "cr": "1"
  },
  "defenses": {
    "ac": { "value": 17, "notes": "chain shirt, shield" },
    "hp": { "average": 21, "formula": "6d6" },
    "damage_resistances": "fire",
    "damage_immunities": "poison",
    "condition_immunities": "frightened, poisoned"
  },
  "abilities": { "str": 10, "dex": 14, "con": 10, "int": 10, "wis": 8, "cha": 10 },
  "senses": { "darkvision": "60 ft.", "passive_perception": 9 },
  "languages": "Common, Goblin",
  "traits": [
    { "name": "Nimble Escape", "desc": "Can Disengage or Hide as bonus action." }
  ],
  "actions": [
    {
      "name": "Scimitar",
      "attack": { "type": "Melee", "to_hit": "+4", "reach": "5 ft.", "damage": "1d6+2 slashing" }
    }
  ]
}
```

See the `examples/` folder for more complete examples.

## Currently Implemented

| Feature | Status |
|---------|--------|
| Ability Scores (STR, DEX, CON, INT, WIS, CHA) | Working |
| Hit Points (max HP) | Working |
| Armor Class | Working |
| Challenge Rating | Working |
| Size & Alignment | Working |
| Senses (darkvision, blindsight, tremorsense, truesight) | Working |
| Damage Resistances | Working |
| Damage Immunities | Working |
| Damage Vulnerabilities | Working |
| Condition Immunities | Working |
| Creature Type | Working |

## Not Yet Implemented

- Saving throw bonuses
- Skill bonuses (Beacon API limitation)
- Passive Perception (Beacon API limitation)
- Languages
- Movement speeds
- Actions/Traits/Reactions (repeating sections)
- Spellcasting

## Known Limitations

The Beacon API (setSheetItem) does not allow creating new integrants of type "Skill" or "Passive". These values can only be set manually through the Roll20 character sheet UI. Passive Perception will auto-calculate as 10 + Wisdom modifier.

## Flexibility

The parser accepts variations:
- `ac: 15` or `ac: { value: 15, notes: "natural armor" }`
- `hp: 45` or `hp: { average: 45, formula: "6d10+12" }`
- `to_hit: "+5"`, `"5"`, or `5`
- `cr: "1/4"`, `0.25`, or `"5"`

## Troubleshooting

- **"Beacon API not available"**: Ensure API Sandbox is set to Experimental
- **Character created but empty**: Check the API console log for errors
- **JSON parse error**: Validate your JSON at jsonlint.com
- **Changes not visible**: Close and reopen the character sheet after import

## License

MIT License - Feel free to modify and distribute.
