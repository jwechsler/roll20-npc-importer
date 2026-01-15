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

### Basic Import

1. Create a **Handout** in Roll20
2. Open the handout and paste your NPC JSON into the **GM Notes** section
3. Save the handout
4. In chat, type: `!import2024npc handout|YourHandoutName`

### Commands

| Command | Description |
|---------|-------------|
| `!import2024npc help` | Show help message |
| `!import2024npc test` | Run a basic parsing test |
| `!import2024npc handout\|Name` | Import NPC from handout |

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
    "hp": { "average": 21, "formula": "6d6" }
  },
  "abilities": { "str": 10, "dex": 14, "con": 10, "int": 10, "wis": 8, "cha": 10 },
  "saves": { "dex": "+4" },
  "skills": { "stealth": "+6" },
  "movement": { "walk": "30 ft." },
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

## Supported Fields

| Section | Fields |
|---------|--------|
| Basic Info | `size`, `type`, `alignment`, `cr`, `xp`, `proficiency_bonus` |
| Defenses | `ac`, `hp`, `damage_vulnerabilities`, `damage_resistances`, `damage_immunities`, `condition_immunities` |
| Abilities | `str`, `dex`, `con`, `int`, `wis`, `cha` |
| Combat | `saves`, `skills`, `movement`, `senses`, `languages` |
| Features | `traits`, `actions`, `bonus_actions`, `reactions` |
| Legendary | `legendary.count`, `legendary.description`, `legendary.actions[]` |
| Spellcasting | `ability`, `caster_level`, `spell_save_dc`, `spell_attack`, `slots`, `spells` |
| Other | `bio` |

## Flexibility

The parser accepts variations:
- `ac: 15` or `ac: { value: 15, notes: "natural armor" }`
- `hp: 45` or `hp: { average: 45, formula: "6d10+12" }`
- `to_hit: "+5"`, `"5"`, or `5`
- `cr: "1/4"`, `0.25`, or `"5"`

## Known Limitations

1. **Beacon Sheet Limitations**: The D&D 2024 sheets have some read-only fields via the API
2. **Spells**: Spell names are stored in traits/description; drag from Compendium for full functionality
3. **Repeating Sections**: Phase 1 does not populate actions as repeating rows (coming in Phase 4)

## Troubleshooting

- **"No attribute or sheet field found"**: Ensure API Sandbox is set to Experimental
- **Character created but empty**: Check the API console log for errors
- **JSON parse error**: Validate your JSON at jsonlint.com

## Development Phases

- [x] **Phase 1**: Foundation - Character creation, basic attributes
- [ ] **Phase 2**: Combat Stats - Abilities, AC, HP, movement
- [ ] **Phase 3**: Defenses - Saves, skills, immunities
- [ ] **Phase 4**: Actions - Repeating sections for all action types
- [ ] **Phase 5**: Spellcasting - Spell slots, DC, descriptions
- [ ] **Phase 6**: Polish - Error handling, documentation

## License

MIT License - Feel free to modify and distribute.
