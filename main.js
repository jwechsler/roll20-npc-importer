/**
 * Roll20 NPC JSON Importer for D&D 5e 2024
 *
 * Usage: !npcimport help
 *        !npcimport test
 *        !npcimport handout|HandoutName
 *
 */

var NPCImporter = NPCImporter || (function() {
    'use strict';

    const VERSION = '3.1.0'; // Removed non-working skill/passive perception code (Beacon API limitation)
    const SCRIPT_NAME = 'NPC Importer';
    const CMD = '!npcimport';
    const DEBUG = true;  // Set to true for verbose logging

    // CR to XP mapping
    const CR_TO_XP = {
        '0': 0, '1/8': 25, '1/4': 50, '1/2': 100,
        '1': 200, '2': 450, '3': 700, '4': 1100, '5': 1800,
        '6': 2300, '7': 2900, '8': 3900, '9': 5000, '10': 5900,
        '11': 7200, '12': 8400, '13': 10000, '14': 11500, '15': 13000,
        '16': 15000, '17': 18000, '18': 20000, '19': 22000, '20': 25000,
        '21': 33000, '22': 41000, '23': 50000, '24': 62000, '25': 75000,
        '26': 90000, '27': 105000, '28': 120000, '29': 135000, '30': 155000
    };

    // CR to Proficiency Bonus mapping
    const CR_TO_PB = {
        '0': 2, '1/8': 2, '1/4': 2, '1/2': 2,
        '1': 2, '2': 2, '3': 2, '4': 2,
        '5': 3, '6': 3, '7': 3, '8': 3,
        '9': 4, '10': 4, '11': 4, '12': 4,
        '13': 5, '14': 5, '15': 5, '16': 5,
        '17': 6, '18': 6, '19': 6, '20': 6,
        '21': 7, '22': 7, '23': 7, '24': 7,
        '25': 8, '26': 8, '27': 8, '28': 8,
        '29': 9, '30': 9
    };

    // ========================================================================
    // LOGGING
    // ========================================================================

    const whisper = function(msg) {
        sendChat(SCRIPT_NAME, '/w gm ' + msg);
    };

    const logDebug = function(msg) {
        if (DEBUG) {
            log('[' + SCRIPT_NAME + '] ' + msg);
        }
    };

    const showError = function(msg) {
        whisper('<div style="border:1px solid #c00;background:#fee;padding:5px;border-radius:3px;color:#c00;"><b>Error:</b> ' + msg + '</div>');
        log('[' + SCRIPT_NAME + '][ERROR] ' + msg);
    };

    const showSuccess = function(msg) {
        whisper('<div style="border:1px solid #0a0;background:#efe;padding:5px;border-radius:3px;color:#070;">' + msg + '</div>');
    };

    const showInfo = function(msg) {
        whisper('<div style="border:1px solid #06c;background:#eef;padding:5px;border-radius:3px;color:#06c;">' + msg + '</div>');
    };

    // ========================================================================
    // HELP COMMAND
    // ========================================================================

    const showHelp = function() {
        logDebug('Showing help');
        const html = '<div style="border:1px solid #666;background:#f5f5f5;padding:10px;border-radius:5px;">' +
            '<b style="font-size:1.2em;">' + SCRIPT_NAME + ' v' + VERSION + '</b>' +
            '<hr style="margin:5px 0;">' +
            '<b>How to Import an NPC:</b><br>' +
            '1. Create a blank NPC character in Roll20<br>' +
            '2. Open it and paste NPC JSON into GM Notes<br>' +
            '3. Run: <code>' + CMD + ' beacon|CharName</code><br><br>' +
            '<b>Commands:</b><br>' +
            '<code>' + CMD + ' help</code> - Show this help<br>' +
            '<code>' + CMD + ' beacon|Name</code> - Import NPC data to character<br>' +
            '<code>' + CMD + ' test</code> - Run basic parsing test<br>' +
            '<code>' + CMD + ' check|Name</code> - Check character attributes<br>' +
            '<code>' + CMD + ' integrants|Name</code> - Show store integrants<br>' +
            '<code>' + CMD + ' dump|Name</code> - Dump all attributes to console<br>' +
            '</div>';
        whisper(html);
    };

    // ========================================================================
    // TEST COMMAND
    // ========================================================================

    const runTest = function() {
        logDebug('Running test');
        showInfo('Running basic test...');

        const testJson = '{"name": "Test Goblin", "basic_info": {"size": "Small", "type": "humanoid", "cr": "1/4"}, "defenses": {"ac": 15, "hp": 7}, "abilities": {"str": 8, "dex": 14, "con": 10, "int": 10, "wis": 8, "cha": 8}}';

        try {
            const npcData = parseJson(testJson);
            showSuccess('Test passed! Parsed NPC: ' + npcData.name);
            showInfo('AC: ' + npcData.defenses.ac.value + ', HP: ' + npcData.defenses.hp.average + ', CR: ' + npcData.basic_info.cr);
        } catch (err) {
            showError('Test failed: ' + err.message);
        }
    };

    // ========================================================================
    // JSON PARSING
    // ========================================================================

    const decodeHtml = function(str) {
        return str
            .replace(/&amp;/g, '&')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/&quot;/g, '"')
            .replace(/&#39;/g, "'")
            .replace(/&apos;/g, "'")
            .replace(/&nbsp;/g, ' ')
            .replace(/<br\s*\/?>/gi, '\n')
            .replace(/<[^>]*>/g, '');
    };

    const parseJson = function(rawInput) {
        if (!rawInput || typeof rawInput !== 'string') {
            throw new Error('No input provided');
        }

        let decoded = decodeHtml(rawInput.trim());
        logDebug('Decoded input: ' + decoded.substring(0, 100) + '...');

        let data;
        try {
            data = JSON.parse(decoded);
        } catch (e) {
            throw new Error('Invalid JSON: ' + e.message);
        }

        if (!data || typeof data !== 'object') {
            throw new Error('JSON must be an object');
        }
        if (!data.name || typeof data.name !== 'string') {
            throw new Error('NPC must have a name');
        }

        return normalizeData(data);
    };

    const normalizeData = function(data) {
        const result = {
            name: data.name.trim(),
            basic_info: {
                size: (data.basic_info && data.basic_info.size) || 'Medium',
                type: (data.basic_info && data.basic_info.type) || '',
                alignment: (data.basic_info && data.basic_info.alignment) || '',
                cr: normalizeCR((data.basic_info && data.basic_info.cr) || ''),
                xp: null,
                proficiency_bonus: null
            },
            defenses: {
                ac: normalizeAC(data.defenses && data.defenses.ac),
                hp: normalizeHP(data.defenses && data.defenses.hp),
                damage_vulnerabilities: (data.defenses && data.defenses.damage_vulnerabilities) || '',
                damage_resistances: (data.defenses && data.defenses.damage_resistances) || '',
                damage_immunities: (data.defenses && data.defenses.damage_immunities) || '',
                condition_immunities: (data.defenses && data.defenses.condition_immunities) || ''
            },
            abilities: normalizeAbilities(data.abilities),
            saves: data.saves || {},
            skills: data.skills || {},
            movement: data.movement || { walk: '30 ft.' },
            senses: data.senses || {},
            languages: data.languages || '',
            traits: data.traits || [],
            actions: data.actions || [],
            bonus_actions: data.bonus_actions || [],
            reactions: data.reactions || [],
            legendary: data.legendary || null,
            spellcasting: data.spellcasting || null,
            bio: data.bio || ''
        };

        // Calculate XP from CR if not provided
        if (result.basic_info.cr && CR_TO_XP[result.basic_info.cr] !== undefined) {
            result.basic_info.xp = CR_TO_XP[result.basic_info.cr];
        }

        // Calculate PB from CR if not provided
        if (result.basic_info.cr && CR_TO_PB[result.basic_info.cr] !== undefined) {
            result.basic_info.proficiency_bonus = '+' + CR_TO_PB[result.basic_info.cr];
        }

        return result;
    };

    const normalizeAC = function(ac) {
        if (ac === undefined || ac === null) return { value: 10, notes: '' };
        if (typeof ac === 'number') return { value: ac, notes: '' };
        if (typeof ac === 'object') {
            return {
                value: parseInt(ac.value, 10) || 10,
                notes: ac.notes || ac.type || ''
            };
        }
        return { value: parseInt(ac, 10) || 10, notes: '' };
    };

    const normalizeHP = function(hp) {
        if (hp === undefined || hp === null) return { average: 1, formula: '' };
        if (typeof hp === 'number') return { average: hp, formula: '' };
        if (typeof hp === 'object') {
            return {
                average: parseInt(hp.average || hp.value, 10) || 1,
                formula: hp.formula || ''
            };
        }
        return { average: parseInt(hp, 10) || 1, formula: '' };
    };

    const normalizeAbilities = function(abilities) {
        const defaults = { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 };
        if (!abilities) return defaults;

        return {
            str: parseInt(abilities.str || abilities.STR, 10) || 10,
            dex: parseInt(abilities.dex || abilities.DEX, 10) || 10,
            con: parseInt(abilities.con || abilities.CON, 10) || 10,
            int: parseInt(abilities.int || abilities.INT, 10) || 10,
            wis: parseInt(abilities.wis || abilities.WIS, 10) || 10,
            cha: parseInt(abilities.cha || abilities.CHA, 10) || 10
        };
    };

    const normalizeCR = function(cr) {
        if (cr === undefined || cr === null) return '';
        if (typeof cr === 'string') return cr;
        if (typeof cr === 'number') {
            if (cr === 0.125) return '1/8';
            if (cr === 0.25) return '1/4';
            if (cr === 0.5) return '1/2';
            return String(cr);
        }
        return '';
    };

    const setAttr = function(charId, name, value) {
        if (value === undefined || value === null || value === '') return false;

        try {
            const existing = findObjs({ _type: 'attribute', _characterid: charId, name: name })[0];
            if (existing) {
                existing.setWithWorker({ current: String(value) });
            } else {
                createObj('attribute', {
                    characterid: charId,
                    name: name,
                    current: String(value)
                });
            }
            logDebug('Set ' + name + ' = ' + value);
            return true;
        } catch (err) {
            logDebug('Failed to set ' + name + ': ' + err.message);
            return false;
        }
    };

    // ========================================================================
    // 2024 BEACON SHEET POPULATION
    // ========================================================================

    const generateUUID = function() {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
            var r = Math.random() * 16 | 0;
            var v = c === 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    };

    // ========================================================================
    // BEACON API POPULATION (Single code path for all imports)
    // ========================================================================

    /**
     * Populate a character using the Beacon API (getSheetItem/setSheetItem).
     * This is the ONLY population function - used by both handout and beacon commands.
     */
    const populateViaBeaconAPI = function(character, npcData) {
        const charId = character.id;
        logDebug('Populating via Beacon API: ' + npcData.name);

        // Verify Beacon API is available
        if (typeof getSheetItem !== 'function' || typeof setSheetItem !== 'function') {
            showError('Beacon API not available. Make sure sandbox is set to Experimental.');
            return;
        }

        showInfo('Getting store via Beacon API...');

        // Get the store via Beacon API
        getSheetItem(charId, 'store').then(function(rawStore) {
            logDebug('Got store via getSheetItem');

            // Handle various return types
            var store;
            if (rawStore === undefined || rawStore === null) {
                store = {};
            } else if (typeof rawStore === 'string') {
                try {
                    store = JSON.parse(rawStore);
                } catch (e) {
                    store = {};
                }
            } else if (typeof rawStore === 'object') {
                store = JSON.parse(JSON.stringify(rawStore));
            } else {
                store = {};
            }

            // Initialize store structure
            if (!store) store = {};
            if (!store.integrants) store.integrants = {};
            if (!store.integrants.integrants) store.integrants.integrants = {};
            if (!store.about) store.about = {};
            if (!store.about.characteristics) store.about.characteristics = {};
            if (!store.character) store.character = {};
            if (!store.npc) store.npc = {};
            if (!store.hitpoints) store.hitpoints = {};
            if (!store.hitpoints.deathSaves) store.hitpoints.deathSaves = { failures: 0, open: false, successes: 0 };

            const integrants = store.integrants.integrants;
            const now = Date.now();

            // Set basic info
            store.about.characteristics.alignment = npcData.basic_info.alignment || '';
            store.about.characteristics.size = npcData.basic_info.size || 'Medium';
            store.character.creatureType = npcData.basic_info.type || '';

            // Set NPC fields
            store.npc.challengeRating = npcData.basic_info.cr || '';
            store.npc.acNotes = npcData.defenses.ac.notes || '';
            store.npc.rollHP = npcData.defenses.hp.formula || '';
            store.hitpoints.currentHP = npcData.defenses.hp.average || 0;


            // ========== ABILITY SCORES ==========
            const abilityData = [
                { id: 'npc-import-str', ability: 'Strength', short: 'str' },
                { id: 'npc-import-dex', ability: 'Dexterity', short: 'dex' },
                { id: 'npc-import-con', ability: 'Constitution', short: 'con' },
                { id: 'npc-import-int', ability: 'Intelligence', short: 'int' },
                { id: 'npc-import-wis', ability: 'Wisdom', short: 'wis' },
                { id: 'npc-import-cha', ability: 'Charisma', short: 'cha' }
            ];

            abilityData.forEach(function(abil, index) {
                const value = npcData.abilities[abil.short] || 10;
                integrants[abil.id] = {
                    _enabled: true,
                    _label: 'NPC Import',
                    ability: abil.ability,
                    arrayPosition: index,
                    builderDisplayName: '',
                    calculation: 'Set Value',
                    childIDs: '[]',
                    createdTime: now,
                    name: '',
                    overwriteDisabled: false,
                    parentDisabled: false,
                    parentID: '',
                    shortID: abil.id.substring(0, 9),
                    source: 'Custom',
                    type: 'Ability Score',
                    valueFormula: { flatValue: value }
                };
                logDebug('Added ability: ' + abil.ability + ' = ' + value);
            });

            // ========== HIT POINTS ==========
            integrants['npc-import-hp'] = {
                _enabled: true,
                _label: 'NPC Import HP',
                arrayPosition: 100,
                calculation: 'Set Value',
                childIDs: '[]',
                createdTime: now,
                hitpointType: 'Maximum',
                isFixed: false,
                isTemp: false,
                name: '',
                overwriteDisabled: false,
                parentDisabled: false,
                parentID: '',
                shortID: 'npc-hp',
                source: 'Custom',
                type: 'Hit Points',
                valueFormula: { flatValue: npcData.defenses.hp.average || 1 }
            };
            logDebug('Added HP: ' + npcData.defenses.hp.average);

            // ========== ARMOR CLASS ==========
            integrants['npc-import-ac'] = {
                _enabled: true,
                _label: 'NPC Import AC',
                arrayPosition: 101,
                calculation: 'Set Value',
                childIDs: '[]',
                createdTime: now,
                defaultAbility: false,
                name: '',
                overwriteDisabled: false,
                parentDisabled: false,
                parentID: '',
                shortID: 'npc-ac',
                source: 'Custom',
                type: 'Armor Class',
                valueFormula: { flatValue: npcData.defenses.ac.value || 10 }
            };
            logDebug('Added AC: ' + npcData.defenses.ac.value);

            // ========== SENSES ==========
            if (npcData.senses) {
                const senseMap = {
                    'darkvision': 'Darkvision',
                    'blindsight': 'Blindsight',
                    'tremorsense': 'Tremorsense',
                    'truesight': 'Truesight'
                };

                Object.keys(senseMap).forEach(function(senseKey) {
                    if (npcData.senses[senseKey]) {
                        const rangeStr = String(npcData.senses[senseKey]);
                        const rangeMatch = rangeStr.match(/(\d+)/);
                        const range = rangeMatch ? parseInt(rangeMatch[1], 10) : 60;

                        integrants['npc-sense-' + senseKey] = {
                            _enabled: true,
                            _label: 'NPC Import ' + senseMap[senseKey],
                            arrayPosition: 200,
                            calculation: 'Set Base',
                            childIDs: '[]',
                            createdTime: now,
                            name: senseMap[senseKey],
                            overwriteDisabled: false,
                            parentDisabled: false,
                            parentID: '',
                            shortID: 'npc-' + senseKey.substring(0, 4),
                            source: 'Custom',
                            type: 'Sense',
                            valueFormula: { flatValue: range }
                        };
                        logDebug('Added sense: ' + senseKey + ' = ' + range + ' ft.');
                    }
                });

            }

            // ========== HELPER: Parse damage type strings ==========
            // Handles formats like "poison; bludgeoning, piercing, and slashing from nonmagical attacks"
            const parseDamageTypes = function(str) {
                const results = [];
                // First split on semicolons to separate distinct groups
                const groups = String(str).split(';').map(function(s) { return s.trim(); }).filter(function(s) { return s; });

                groups.forEach(function(group) {
                    // If it contains "from" it's a conditional immunity - keep as one entry
                    if (group.toLowerCase().indexOf(' from ') !== -1) {
                        results.push(group);
                    } else {
                        // Simple list - split on commas
                        const parts = group.split(',').map(function(s) { return s.trim(); }).filter(function(s) { return s; });
                        parts.forEach(function(part) { results.push(part); });
                    }
                });
                return results;
            };

            // ========== DAMAGE RESISTANCES ==========
            if (npcData.defenses && npcData.defenses.damage_resistances) {
                const resistances = parseDamageTypes(npcData.defenses.damage_resistances);
                resistances.forEach(function(damageType, index) {
                    if (damageType) {
                        const normalizedType = damageType.charAt(0).toUpperCase() + damageType.slice(1).toLowerCase();
                        integrants['npc-resist-' + damageType.toLowerCase().replace(/[^a-z]/g, '-').substring(0, 20)] = {
                            _enabled: true,
                            _label: 'NPC Resistance: ' + normalizedType,
                            arrayPosition: 300 + index,
                            childIDs: '[]',
                            createdTime: now,
                            damage: normalizedType,
                            defense: 'Resistance',
                            name: '',
                            overwriteDisabled: false,
                            parentDisabled: false,
                            parentID: '',
                            shortID: 'npc-res-' + index,
                            source: 'Custom',
                            type: 'Defense'
                        };
                        logDebug('Added resistance: ' + normalizedType);
                    }
                });
            }

            // ========== DAMAGE IMMUNITIES ==========
            if (npcData.defenses && npcData.defenses.damage_immunities) {
                const immunities = parseDamageTypes(npcData.defenses.damage_immunities);
                immunities.forEach(function(damageType, index) {
                    if (damageType) {
                        const normalizedType = damageType.charAt(0).toUpperCase() + damageType.slice(1).toLowerCase();
                        integrants['npc-immune-' + damageType.toLowerCase().replace(/[^a-z]/g, '-').substring(0, 20)] = {
                            _enabled: true,
                            _label: 'NPC Immunity: ' + normalizedType,
                            arrayPosition: 400 + index,
                            childIDs: '[]',
                            createdTime: now,
                            damage: normalizedType,
                            defense: 'Immunity',
                            name: '',
                            overwriteDisabled: false,
                            parentDisabled: false,
                            parentID: '',
                            shortID: 'npc-imm-' + index,
                            source: 'Custom',
                            type: 'Defense'
                        };
                        logDebug('Added immunity: ' + normalizedType);
                    }
                });
            }

            // ========== DAMAGE VULNERABILITIES ==========
            if (npcData.defenses && npcData.defenses.damage_vulnerabilities) {
                const vulnerabilities = parseDamageTypes(npcData.defenses.damage_vulnerabilities);
                vulnerabilities.forEach(function(damageType, index) {
                    if (damageType) {
                        const normalizedType = damageType.charAt(0).toUpperCase() + damageType.slice(1).toLowerCase();
                        integrants['npc-vuln-' + damageType.toLowerCase().replace(/[^a-z]/g, '-').substring(0, 20)] = {
                            _enabled: true,
                            _label: 'NPC Vulnerability: ' + normalizedType,
                            arrayPosition: 500 + index,
                            childIDs: '[]',
                            createdTime: now,
                            damage: normalizedType,
                            defense: 'Vulnerability',
                            name: '',
                            overwriteDisabled: false,
                            parentDisabled: false,
                            parentID: '',
                            shortID: 'npc-vul-' + index,
                            source: 'Custom',
                            type: 'Defense'
                        };
                        logDebug('Added vulnerability: ' + normalizedType);
                    }
                });
            }

            // ========== CONDITION IMMUNITIES ==========
            if (npcData.defenses && npcData.defenses.condition_immunities) {
                const conditions = String(npcData.defenses.condition_immunities).split(',').map(function(s) { return s.trim(); });
                conditions.forEach(function(condition, index) {
                    if (condition) {
                        const normalizedCond = condition.charAt(0).toUpperCase() + condition.slice(1).toLowerCase();
                        integrants['npc-cond-immune-' + condition.toLowerCase().replace(/\s+/g, '-')] = {
                            _enabled: true,
                            _label: 'NPC Condition Immunity: ' + normalizedCond,
                            arrayPosition: 600 + index,
                            childIDs: '[]',
                            condition: normalizedCond,
                            createdTime: now,
                            defense: 'Immunity',
                            name: '',
                            overwriteDisabled: false,
                            parentDisabled: false,
                            parentID: '',
                            shortID: 'npc-cnd-' + index,
                            source: 'Custom',
                            type: 'Defense'
                        };
                        logDebug('Added condition immunity: ' + normalizedCond);
                    }
                });
            }

            logDebug('Total integrants: ' + Object.keys(integrants).length);

            // Write the store back via Beacon API
            showInfo('Setting store via Beacon API (' + Object.keys(integrants).length + ' integrants)...');

            setSheetItem(charId, 'store', store).then(function(result) {
                logDebug('setSheetItem store completed');
                showSuccess('Imported <b>' + npcData.name + '</b> via Beacon API!<br>Close and reopen the character sheet to see changes.');
            }).catch(function(err) {
                logDebug('setSheetItem store failed: ' + err);
                showError('Failed to set store: ' + err);
            });

        }).catch(function(err) {
            logDebug('getSheetItem store failed: ' + err);
            showError('Failed to get store: ' + err);
        });
    };

    // ========================================================================
    // LEGACY FUNCTIONS (deprecated - kept for reference)
    // ========================================================================

    // Try using the experimental Beacon API (async)
    const tryBeaconAPI = function(charId, property, value) {
        if (typeof setSheetItem === 'function') {
            try {
                logDebug('Trying setSheetItem for ' + property);
                setSheetItem(charId, property, value);
                return true;
            } catch (e) {
                logDebug('setSheetItem failed: ' + e.message);
            }
        }
        return false;
    };

    const populateBeaconSheet = function(character, npcData) {
        const charId = character.id;
        logDebug('Populating Beacon 2024 sheet for: ' + npcData.name);

        // Set required Beacon sheet attributes
        setAttr(charId, 'appState', 'npc');
        setAttr(charId, 'sheetVersion', '11');
        setAttr(charId, 'updateId', generateUUID());

        // Set minimal builder attribute
        const builder = {
            abilities: { assignAllToggled: false, generationMethod: 'Standard Array', hasVisited: false },
            hasCompletedOnce: false,
            isInProgress: false
        };
        setAttr(charId, 'builder', JSON.stringify(builder));

        // Get the existing store attribute
        const storeAttr = findObjs({ _type: 'attribute', _characterid: charId, name: 'store' })[0];

        let store = {};
        if (storeAttr) {
            const storeVal = storeAttr.get('current');
            logDebug('Store value type: ' + typeof storeVal);

            if (typeof storeVal === 'object' && storeVal !== null) {
                // Already an object
                store = storeVal;
                logDebug('Loaded existing store (object)');
            } else if (typeof storeVal === 'string' && storeVal.trim().startsWith('{')) {
                // JSON string
                try {
                    store = JSON.parse(storeVal);
                    logDebug('Loaded existing store (parsed JSON)');
                } catch (e) {
                    logDebug('Failed to parse store JSON: ' + e.message);
                }
            } else {
                logDebug('Store is empty or invalid, starting fresh');
            }
        }

        // Initialize store structure if needed
        if (!store.integrants) store.integrants = { integrants: {} };
        if (!store.integrants.integrants) store.integrants.integrants = {};
        if (!store.about) store.about = { characteristics: {} };
        if (!store.npc) store.npc = {};
        if (!store.hitpoints) store.hitpoints = { currentHP: 0, deathSaves: { failures: 0, open: false, successes: 0 } };

        const integrants = store.integrants.integrants;
        const now = Date.now();

        // Set alignment and size
        store.about.characteristics = {
            alignment: npcData.basic_info.alignment || '',
            size: npcData.basic_info.size || 'Medium'
        };

        // Set NPC fields
        store.npc.challengeRating = npcData.basic_info.cr || '';
        store.npc.acNotes = npcData.defenses.ac.notes || '';
        store.npc.rollHP = npcData.defenses.hp.formula || '';

        // Set current HP
        store.hitpoints.currentHP = npcData.defenses.hp.average || 0;

        // Add ability score integrants
        const abilityNames = ['Strength', 'Dexterity', 'Constitution', 'Intelligence', 'Wisdom', 'Charisma'];
        const abilityShort = { 'Strength': 'str', 'Dexterity': 'dex', 'Constitution': 'con', 'Intelligence': 'int', 'Wisdom': 'wis', 'Charisma': 'cha' };

        abilityNames.forEach(function(ability, index) {
            const shortName = abilityShort[ability];
            const value = npcData.abilities[shortName] || 10;
            const uuid = generateUUID();

            integrants[uuid] = {
                _enabled: true,
                _label: 'Override (Custom)',
                ability: ability,
                arrayPosition: 100 + index,
                builderDisplayName: '',
                calculation: 'Set Value',
                childIDs: '[]',
                createdTime: now,
                name: '',
                overwriteDisabled: false,
                parentDisabled: false,
                parentID: '',
                shortID: generateUUID().substring(0, 9),
                source: 'Custom',
                type: 'Ability Score',
                valueFormula: {
                    flatValue: value
                }
            };
        });

        // Add HP integrant
        const hpUuid = generateUUID();
        integrants[hpUuid] = {
            _enabled: true,
            _label: 'Override Max HP',
            arrayPosition: 110,
            builderDisplayName: '',
            calculation: 'Set Value',
            childIDs: '[]',
            createdTime: now,
            hitpointType: 'Maximum',
            isFixed: false,
            isTemp: false,
            name: '',
            overwriteDisabled: false,
            parentDisabled: false,
            parentID: '',
            shortID: generateUUID().substring(0, 9),
            source: 'Custom',
            type: 'Hit Points',
            valueFormula: {
                flatValue: npcData.defenses.hp.average || 1
            }
        };

        // Add AC integrant (use the standard ID)
        integrants['armor-class-override-total'] = {
            _enabled: true,
            _label: 'Custom AC',
            arrayPosition: 111,
            builderDisplayName: '',
            calculation: 'Set Value',
            childIDs: '[]',
            createdTime: now,
            defaultAbility: false,
            name: '',
            overwriteDisabled: false,
            parentDisabled: false,
            parentID: '',
            shortID: generateUUID().substring(0, 9),
            source: 'Custom',
            type: 'Armor Class',
            valueFormula: {
                flatValue: npcData.defenses.ac.value || 10
            }
        };

        // Write the store back
        const storeJson = JSON.stringify(store);
        logDebug('Store JSON length: ' + storeJson.length);

        // Log what we're writing (truncated for readability)
        logDebug('Writing store with ' + Object.keys(integrants).length + ' integrants');

        // APPROACH 1: Try using setWithWorker
        if (storeAttr) {
            storeAttr.setWithWorker({ current: storeJson });
            logDebug('Store updated via setWithWorker');

            // APPROACH 2: If the above doesn't work, try remove and recreate
            // Uncomment the following block if setWithWorker doesn't persist:
            /*
            storeAttr.remove();
            createObj('attribute', {
                characterid: charId,
                name: 'store',
                current: storeJson
            });
            logDebug('Store recreated via remove+createObj');
            */
        } else {
            createObj('attribute', {
                characterid: charId,
                name: 'store',
                current: storeJson
            });
            logDebug('Store created via createObj');
        }

        // Also try setting individual updateId to trigger sheet refresh
        setAttr(charId, 'updateId', generateUUID());

        // Verify the write by reading back immediately
        setTimeout(function() {
            const verifyAttr = findObjs({ _type: 'attribute', _characterid: charId, name: 'store' })[0];
            if (verifyAttr) {
                const verifyVal = verifyAttr.get('current');
                const verifyLen = typeof verifyVal === 'string' ? verifyVal.length : JSON.stringify(verifyVal).length;
                logDebug('Verification - store length after write: ' + verifyLen);

                // Check if our integrants are there
                let verifyStore;
                if (typeof verifyVal === 'string') {
                    try { verifyStore = JSON.parse(verifyVal); } catch(e) {}
                } else {
                    verifyStore = verifyVal;
                }

                if (verifyStore && verifyStore.integrants && verifyStore.integrants.integrants) {
                    const count = Object.keys(verifyStore.integrants.integrants).length;
                    logDebug('Verification - integrant count: ' + count);
                } else {
                    logDebug('Verification - integrants structure not found!');
                }
            } else {
                logDebug('Verification - store attribute not found!');
            }
        }, 100);

        // Also set legacy attributes for token bars
        setAttr(charId, 'hp', npcData.defenses.hp.average);
        setAttr(charId, 'hp|max', npcData.defenses.hp.average);

        // Try Beacon API for direct property setting (experimental)
        if (typeof setSheetItem === 'function') {
            logDebug('Attempting direct Beacon API setSheetItem calls...');

            // Try setting ability scores directly
            const abilityProps = {
                'strength': npcData.abilities.str,
                'dexterity': npcData.abilities.dex,
                'constitution': npcData.abilities.con,
                'intelligence': npcData.abilities.int,
                'wisdom': npcData.abilities.wis,
                'charisma': npcData.abilities.cha
            };

            for (var prop in abilityProps) {
                if (abilityProps.hasOwnProperty(prop)) {
                    try {
                        // setSheetItem returns a promise - handle it
                        var promise = setSheetItem(charId, prop, abilityProps[prop]);
                        if (promise && typeof promise.then === 'function') {
                            promise.then(function() {
                                logDebug('setSheetItem ' + prop + ' completed successfully');
                            }).catch(function(err) {
                                logDebug('setSheetItem ' + prop + ' promise rejected: ' + err);
                            });
                        }
                        logDebug('setSheetItem ' + prop + ' = ' + abilityProps[prop]);
                    } catch (e) {
                        logDebug('setSheetItem ' + prop + ' failed: ' + e.message);
                    }
                }
            }

            // Try various property names for AC and HP
            var acHpProps = [
                ['ac', npcData.defenses.ac.value],
                ['armor_class', npcData.defenses.ac.value],
                ['armorclass', npcData.defenses.ac.value],
                ['hp', npcData.defenses.hp.average],
                ['hp_max', npcData.defenses.hp.average],
                ['hit_points', npcData.defenses.hp.average],
                ['hit_points_max', npcData.defenses.hp.average],
                ['hitpoints', npcData.defenses.hp.average],
                ['max_hp', npcData.defenses.hp.average]
            ];

            acHpProps.forEach(function(pair) {
                try {
                    var promise = setSheetItem(charId, pair[0], pair[1]);
                    if (promise && typeof promise.then === 'function') {
                        promise.then(function() {
                            logDebug('setSheetItem ' + pair[0] + ' completed');
                        }).catch(function(err) {
                            logDebug('setSheetItem ' + pair[0] + ' rejected: ' + err);
                        });
                    }
                } catch (e) {
                    // Silently ignore - we're trying multiple property names
                }
            });

            logDebug('setSheetItem calls initiated (async)');
        } else {
            logDebug('setSheetItem not available (sandbox may not be Experimental)');
        }

        return 6 + abilityNames.length; // Count of items set
    };

    const populateCharacter = function(character, npcData) {
        const charId = character.id;

        // Check if this is a Beacon sheet
        const sheetName = character.get('charactersheetname') || '';
        logDebug('Sheet name: ' + sheetName);

        if (sheetName === 'dnd2024byroll20' || sheetName === '') {
            // Try Beacon approach
            return populateBeaconSheet(character, npcData);
        }

        // Legacy sheet population
        let successCount = 0;

        // NPC flag
        if (setAttr(charId, 'npc', '1')) successCount++;
        if (setAttr(charId, 'npc_name', npcData.name)) successCount++;

        // Type string
        const typeStr = (npcData.basic_info.size + ' ' + npcData.basic_info.type).trim();
        if (setAttr(charId, 'npc_type', typeStr)) successCount++;
        if (setAttr(charId, 'npc_alignment', npcData.basic_info.alignment)) successCount++;

        // AC and HP
        if (setAttr(charId, 'npc_ac', npcData.defenses.ac.value)) successCount++;
        if (setAttr(charId, 'npc_actype', npcData.defenses.ac.notes)) successCount++;
        if (setAttr(charId, 'hp', npcData.defenses.hp.average)) successCount++;
        if (setAttr(charId, 'hp|max', npcData.defenses.hp.average)) successCount++;
        if (setAttr(charId, 'npc_hpformula', npcData.defenses.hp.formula)) successCount++;

        // Abilities
        const abilityMap = {
            str: 'strength', dex: 'dexterity', con: 'constitution',
            int: 'intelligence', wis: 'wisdom', cha: 'charisma'
        };
        for (var short in abilityMap) {
            if (abilityMap.hasOwnProperty(short)) {
                var long = abilityMap[short];
                var val = npcData.abilities[short] || 10;
                if (setAttr(charId, long, val)) successCount++;
                var mod = Math.floor((val - 10) / 2);
                if (setAttr(charId, long + '_mod', mod)) successCount++;
            }
        }

        // CR, XP, PB
        if (setAttr(charId, 'npc_challenge', npcData.basic_info.cr)) successCount++;
        if (setAttr(charId, 'npc_xp', npcData.basic_info.xp)) successCount++;
        if (setAttr(charId, 'npc_pb', npcData.basic_info.proficiency_bonus)) successCount++;

        // Defenses
        if (setAttr(charId, 'npc_vulnerabilities', npcData.defenses.damage_vulnerabilities)) successCount++;
        if (setAttr(charId, 'npc_resistances', npcData.defenses.damage_resistances)) successCount++;
        if (setAttr(charId, 'npc_immunities', npcData.defenses.damage_immunities)) successCount++;
        if (setAttr(charId, 'npc_condition_immunities', npcData.defenses.condition_immunities)) successCount++;

        // Languages
        if (setAttr(charId, 'npc_languages', npcData.languages)) successCount++;

        // Bio
        if (npcData.bio) {
            try {
                character.set('bio', npcData.bio);
                successCount++;
            } catch (e) {
                logDebug('Failed to set bio: ' + e.message);
            }
        }

        return successCount;
    };

    // ========================================================================
    // HANDOUT IMPORT
    // ========================================================================

    // ========================================================================
    // DIAGNOSTIC: CHECK CHARACTER ATTRIBUTES
    // ========================================================================

    const checkCharacter = function(charName) {
        const chars = findObjs({ _type: 'character', name: charName });
        if (!chars || chars.length === 0) {
            showError('Character "' + charName + '" not found');
            return;
        }

        const char = chars[0];
        const attrs = findObjs({ _type: 'attribute', _characterid: char.id });

        let html = '<b>Attributes for ' + charName + ':</b><br>';
        const importantAttrs = ['npc', 'npc_name', 'npc_type', 'npc_ac', 'hp', 'strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma', 'npc_challenge'];

        importantAttrs.forEach(function(name) {
            const attr = attrs.find(function(a) { return a.get('name') === name; });
            if (attr) {
                html += name + ': <b>' + attr.get('current') + '</b><br>';
            } else {
                html += name + ': <i>(not set)</i><br>';
            }
        });

        html += '<br>Total attributes: ' + attrs.length;
        showInfo(html);
    };

    // Test setting a specific property via Beacon API
    const testBeaconSet = function(charName, property, value) {
        const chars = findObjs({ _type: 'character', name: charName });
        if (!chars || chars.length === 0) {
            showError('Character "' + charName + '" not found');
            return;
        }

        const charId = chars[0].id;

        if (typeof setSheetItem !== 'function') {
            showError('setSheetItem not available');
            return;
        }

        showInfo('Setting ' + property + ' = ' + value + ' via setSheetItem...');

        try {
            var promise = setSheetItem(charId, property, value);
            if (promise && typeof promise.then === 'function') {
                promise.then(function(result) {
                    log('setSheetItem SUCCESS: ' + property + ' = ' + value);
                    log('Result: ' + JSON.stringify(result));
                    showSuccess('setSheetItem ' + property + ' completed! Result: ' + JSON.stringify(result));
                }).catch(function(err) {
                    log('setSheetItem REJECTED: ' + property + ' - ' + err);
                    showError('setSheetItem ' + property + ' rejected: ' + err);
                });
            } else {
                log('setSheetItem returned: ' + typeof promise);
                showInfo('setSheetItem called (no promise returned)');
            }
        } catch (e) {
            showError('setSheetItem threw: ' + e.message);
        }
    };

    // Test reading a property via Beacon API
    const testBeaconGet = function(charName, property) {
        const chars = findObjs({ _type: 'character', name: charName });
        if (!chars || chars.length === 0) {
            showError('Character "' + charName + '" not found');
            return;
        }

        const charId = chars[0].id;

        if (typeof getSheetItem !== 'function') {
            showError('getSheetItem not available');
            return;
        }

        showInfo('Getting ' + property + ' via getSheetItem...');

        try {
            var promise = getSheetItem(charId, property);
            if (promise && typeof promise.then === 'function') {
                promise.then(function(result) {
                    log('getSheetItem SUCCESS: ' + property + ' = ' + JSON.stringify(result));
                    showSuccess(property + ' = ' + JSON.stringify(result));
                }).catch(function(err) {
                    log('getSheetItem REJECTED: ' + property + ' - ' + err);
                    showError('getSheetItem ' + property + ' rejected: ' + err);
                });
            } else {
                log('getSheetItem returned: ' + typeof promise);
            }
        } catch (e) {
            showError('getSheetItem threw: ' + e.message);
        }
    };

    const checkAPICapabilities = function() {
        let html = '<b>API Capabilities Check:</b><br>';

        // Check for Beacon API functions using try/catch
        try {
            if (typeof setSheetItem === 'function') {
                html += 'setSheetItem: <b style="color:green;">Available</b><br>';
            } else {
                html += 'setSheetItem: <i style="color:red;">Not a function (type: ' + typeof setSheetItem + ')</i><br>';
            }
        } catch (e) {
            html += 'setSheetItem: <i style="color:red;">Not defined</i><br>';
        }

        try {
            if (typeof getSheetItem === 'function') {
                html += 'getSheetItem: <b style="color:green;">Available</b><br>';
            } else {
                html += 'getSheetItem: <i style="color:red;">Not a function</i><br>';
            }
        } catch (e) {
            html += 'getSheetItem: <i style="color:red;">Not defined</i><br>';
        }

        try {
            if (typeof getSheetFields === 'function') {
                html += 'getSheetFields: <b style="color:green;">Available</b><br>';
            } else {
                html += 'getSheetFields: <i style="color:red;">Not a function</i><br>';
            }
        } catch (e) {
            html += 'getSheetFields: <i style="color:red;">Not defined</i><br>';
        }

        // Check for standard Roll20 API functions
        html += '<br><b>Standard API:</b><br>';
        html += 'createObj: ' + (typeof createObj === 'function' ? 'Available' : 'Missing') + '<br>';
        html += 'findObjs: ' + (typeof findObjs === 'function' ? 'Available' : 'Missing') + '<br>';
        html += 'getAttrByName: ' + (typeof getAttrByName === 'function' ? 'Available' : 'Missing') + '<br>';

        // Log to console
        log('=== API CAPABILITIES ===');
        try { log('setSheetItem: ' + (typeof setSheetItem)); } catch(e) { log('setSheetItem: undefined'); }
        try { log('getSheetItem: ' + (typeof getSheetItem)); } catch(e) { log('getSheetItem: undefined'); }
        try { log('getSheetFields: ' + (typeof getSheetFields)); } catch(e) { log('getSheetFields: undefined'); }
        log('========================');

        showInfo(html);
    };

    // Dump full structure of a specific integrant type
    const dumpIntegrantType = function(charName, typeName) {
        const chars = findObjs({ _type: 'character', name: charName });
        if (!chars || chars.length === 0) {
            showError('Character "' + charName + '" not found');
            return;
        }

        const char = chars[0];
        const storeAttr = findObjs({ _type: 'attribute', _characterid: char.id, name: 'store' })[0];

        if (!storeAttr) {
            showError('No store attribute found');
            return;
        }

        const storeVal = storeAttr.get('current');
        let store;

        if (typeof storeVal === 'string') {
            try { store = JSON.parse(storeVal); } catch (e) { showError('Parse error'); return; }
        } else {
            store = storeVal;
        }

        if (!store || !store.integrants || !store.integrants.integrants) {
            showError('No integrants found');
            return;
        }

        const integrants = store.integrants.integrants;

        log('=== FULL DUMP: ' + typeName + ' integrants for ' + charName + ' ===');

        let count = 0;
        for (var key in integrants) {
            if (integrants.hasOwnProperty(key)) {
                const int = integrants[key];
                if (int.type && int.type.toLowerCase() === typeName.toLowerCase()) {
                    log('--- ' + key + ' ---');
                    log(JSON.stringify(int, null, 2));
                    count++;
                }
            }
        }

        log('=== END: ' + count + ' integrants of type ' + typeName + ' ===');

        // Also dump store sections for reference
        if (typeName.toLowerCase() === 'npc' || typeName.toLowerCase() === 'all') {
            log('=== store.npc ===');
            log(JSON.stringify(store.npc, null, 2));
            log('=== store.about ===');
            log(JSON.stringify(store.about, null, 2));
        }

        // Dump store structure overview
        if (typeName.toLowerCase() === 'store' || typeName.toLowerCase() === 'all') {
            log('=== STORE KEYS ===');
            log(Object.keys(store).join(', '));

            // Dump each section's keys (not full content)
            for (var section in store) {
                if (store.hasOwnProperty(section) && section !== 'integrants') {
                    log('--- store.' + section + ' keys ---');
                    if (typeof store[section] === 'object' && store[section] !== null) {
                        log(Object.keys(store[section]).join(', '));
                    } else {
                        log('(not an object: ' + typeof store[section] + ')');
                    }
                }
            }
        }

        // Dump character section for languages
        if (typeName.toLowerCase() === 'character' || typeName.toLowerCase() === 'all') {
            log('=== store.character ===');
            log(JSON.stringify(store.character, null, 2));
        }

        showInfo('Dumped ' + count + ' integrants of type "' + typeName + '" to API console.');
    };

    const dumpIntegrants = function(charName) {
        const chars = findObjs({ _type: 'character', name: charName });
        if (!chars || chars.length === 0) {
            showError('Character "' + charName + '" not found');
            return;
        }

        const char = chars[0];
        const storeAttr = findObjs({ _type: 'attribute', _characterid: char.id, name: 'store' })[0];

        if (!storeAttr) {
            showError('No store attribute found');
            return;
        }

        const storeVal = storeAttr.get('current');
        let store;

        if (typeof storeVal === 'string') {
            try {
                store = JSON.parse(storeVal);
            } catch (e) {
                showError('Failed to parse store: ' + e.message);
                return;
            }
        } else {
            store = storeVal;
        }

        if (!store || !store.integrants || !store.integrants.integrants) {
            showError('No integrants found in store');
            return;
        }

        const integrants = store.integrants.integrants;
        const keys = Object.keys(integrants);

        log('=== INTEGRANTS DUMP: ' + charName + ' ===');
        log('Total integrants: ' + keys.length);

        // Group by type
        const byType = {};
        keys.forEach(function(key) {
            const int = integrants[key];
            const type = int.type || 'unknown';
            if (!byType[type]) byType[type] = [];
            byType[type].push({ key: key, data: int });
        });

        for (var type in byType) {
            if (byType.hasOwnProperty(type)) {
                log('--- ' + type + ' (' + byType[type].length + ') ---');
                byType[type].forEach(function(item) {
                    if (type === 'Ability Score') {
                        log('  ' + item.data.ability + ': ' + (item.data.valueFormula && item.data.valueFormula.flatValue));
                    } else {
                        log('  ' + item.key.substring(0, 20) + ': ' + (item.data._label || item.data.name || 'unnamed'));
                    }
                });
            }
        }

        log('=== END INTEGRANTS ===');

        // Show summary in chat
        let html = '<b>Integrants for ' + charName + ':</b><br>';
        html += 'Total: ' + keys.length + '<br><br>';

        for (var t in byType) {
            if (byType.hasOwnProperty(t)) {
                html += '<b>' + t + '</b>: ' + byType[t].length + '<br>';
            }
        }

        // Show ability scores specifically
        if (byType['Ability Score']) {
            html += '<br><b>Ability Scores:</b><br>';
            byType['Ability Score'].forEach(function(item) {
                const val = item.data.valueFormula && item.data.valueFormula.flatValue;
                html += item.data.ability + ': ' + val + '<br>';
            });
        }

        html += '<br><i>See API console for full dump.</i>';
        showInfo(html);
    };

    const dumpCharacter = function(charName) {
        const chars = findObjs({ _type: 'character', name: charName });
        if (!chars || chars.length === 0) {
            showError('Character "' + charName + '" not found');
            return;
        }

        const char = chars[0];
        const attrs = findObjs({ _type: 'attribute', _characterid: char.id });

        // Sort attributes by name
        attrs.sort(function(a, b) {
            return a.get('name').localeCompare(b.get('name'));
        });

        // Log to API console (full dump)
        log('========================================');
        log('ATTRIBUTE DUMP: ' + charName);
        log('Character ID: ' + char.id);
        log('Sheet: ' + (char.get('charactersheetname') || 'unknown'));
        log('========================================');

        attrs.forEach(function(attr) {
            const name = attr.get('name');
            const current = attr.get('current');
            const max = attr.get('max');

            // For store/builder, try to inspect the value
            if (name === 'store' || name === 'builder') {
                log('--- ' + name + ' ---');
                log('typeof: ' + typeof current);
                log('constructor: ' + (current && current.constructor ? current.constructor.name : 'none'));

                // Try different serialization methods
                try {
                    if (typeof current === 'string') {
                        log('(string value, length ' + current.length + ')');
                        // Try parsing if it's a string
                        const parsed = JSON.parse(current);
                        log(JSON.stringify(parsed, null, 2));
                    } else if (typeof current === 'object' && current !== null) {
                        log('(object value)');
                        log(JSON.stringify(current, null, 2));
                    } else {
                        log('raw: ' + String(current));
                    }
                } catch (e) {
                    log('serialization error: ' + e.message);
                    log('raw toString: ' + String(current));
                    // Try Object.keys
                    if (typeof current === 'object' && current !== null) {
                        log('keys: ' + Object.keys(current).join(', '));
                    }
                }
                log('--- end ' + name + ' ---');
            } else if (max) {
                log(name + ': ' + current + ' (max: ' + max + ')');
            } else {
                log(name + ': ' + current);
            }
        });

        log('========================================');
        log('Total: ' + attrs.length + ' attributes');
        log('========================================');

        // Show summary in chat
        let html = '<b>Dumped ' + attrs.length + ' attributes for ' + charName + '</b><br>';
        html += 'Sheet: ' + (char.get('charactersheetname') || 'unknown') + '<br><br>';
        html += '<b>Check the API Console Log for full list.</b><br><br>';

        // Show first 20 non-repeating attributes in chat
        html += '<b>Sample (non-repeating):</b><br>';
        let count = 0;
        attrs.forEach(function(attr) {
            const name = attr.get('name');
            if (!name.startsWith('repeating_') && count < 20) {
                const val = attr.get('current');
                const display = (val && val.length > 30) ? val.substring(0, 30) + '...' : val;
                html += '<code>' + name + '</code>: ' + display + '<br>';
                count++;
            }
        });

        if (attrs.length > 20) {
            html += '<i>... and ' + (attrs.length - 20) + ' more (see API console)</i>';
        }

        showInfo(html);
    };

    // ========================================================================
    // UPDATE EXISTING CHARACTER
    // ========================================================================

    // Alternative approach: delete and recreate store
    const updateCharacterRecreate = function(charName) {
        logDebug('Looking for character (recreate mode): ' + charName);

        const chars = findObjs({ _type: 'character', name: charName });
        if (!chars || chars.length === 0) {
            showError('Character "' + charName + '" not found');
            return;
        }

        const character = chars[0];
        const charId = character.id;
        logDebug('Found character: ' + charId);

        // Get GM Notes from the character
        character.get('gmnotes', function(notes) {
            if (!notes || notes === 'null' || notes.trim() === '') {
                showError('Character "' + charName + '" has no GM Notes.');
                return;
            }

            try {
                const npcData = parseJson(notes);
                logDebug('Parsed NPC: ' + npcData.name);

                // Delete existing store
                const storeAttr = findObjs({ _type: 'attribute', _characterid: charId, name: 'store' })[0];
                if (storeAttr) {
                    storeAttr.remove();
                    logDebug('Removed existing store attribute');
                }

                // Build new store from scratch
                const now = Date.now();
                const store = {
                    integrants: { integrants: {} },
                    about: {
                        characteristics: {
                            alignment: npcData.basic_info.alignment || '',
                            size: npcData.basic_info.size || 'Medium'
                        }
                    },
                    npc: {
                        challengeRating: npcData.basic_info.cr || '',
                        acNotes: npcData.defenses.ac.notes || '',
                        rollHP: npcData.defenses.hp.formula || ''
                    },
                    hitpoints: {
                        currentHP: npcData.defenses.hp.average || 0,
                        deathSaves: { failures: 0, open: false, successes: 0 }
                    }
                };

                const integrants = store.integrants.integrants;

                // Add ability scores
                const abilityNames = ['Strength', 'Dexterity', 'Constitution', 'Intelligence', 'Wisdom', 'Charisma'];
                const abilityShort = { 'Strength': 'str', 'Dexterity': 'dex', 'Constitution': 'con', 'Intelligence': 'int', 'Wisdom': 'wis', 'Charisma': 'cha' };

                abilityNames.forEach(function(ability, index) {
                    const shortName = abilityShort[ability];
                    const value = npcData.abilities[shortName] || 10;
                    const uuid = generateUUID();

                    integrants[uuid] = {
                        _enabled: true,
                        _label: 'NPC Import',
                        ability: ability,
                        arrayPosition: index,
                        calculation: 'Set Value',
                        childIDs: '[]',
                        createdTime: now,
                        name: '',
                        overwriteDisabled: false,
                        parentDisabled: false,
                        parentID: '',
                        shortID: generateUUID().substring(0, 9),
                        source: 'Custom',
                        type: 'Ability Score',
                        valueFormula: { flatValue: value }
                    };
                });

                // Create new store
                createObj('attribute', {
                    characterid: charId,
                    name: 'store',
                    current: JSON.stringify(store)
                });

                // Set supporting attributes
                setAttr(charId, 'appState', 'npc');
                setAttr(charId, 'sheetVersion', '11');
                setAttr(charId, 'updateId', generateUUID());

                showSuccess('Recreated store for <b>' + npcData.name + '</b>');
                showInfo('Refresh the character sheet to see changes.');

            } catch (err) {
                showError(err.message);
            }
        });
    };

    // Update using Beacon API (getSheetItem/setSheetItem for store)
    /**
     * Update an existing character via Beacon API.
     * Reads JSON from the character's GM Notes.
     */
    const updateCharacterBeacon = function(charName) {
        logDebug('Looking for character (Beacon mode): ' + charName);

        const chars = findObjs({ _type: 'character', name: charName });
        if (!chars || chars.length === 0) {
            showError('Character "' + charName + '" not found');
            return;
        }

        const character = chars[0];
        logDebug('Found character: ' + character.id);

        // Get GM Notes from the character
        character.get('gmnotes', function(notes) {
            logDebug('Got GM notes, length: ' + (notes ? notes.length : 0));

            if (!notes || notes === 'null' || notes.trim() === '') {
                showError('Character "' + charName + '" has no GM Notes. Paste your NPC JSON into the GM Notes field.');
                return;
            }

            let npcData;
            try {
                npcData = parseJson(notes);
                logDebug('Parsed NPC: ' + npcData.name);
            } catch (err) {
                showError(err.message);
                return;
            }

            // Update character name if different
            if (npcData.name && npcData.name !== charName) {
                character.set('name', npcData.name);
            }

            // Use the single Beacon API code path
            populateViaBeaconAPI(character, npcData);
        });
    };

    // Legacy alias - just calls the Beacon version
    const updateCharacter = function(charName) {
        updateCharacterBeacon(charName);
    };

    // ========================================================================
    // COMMAND HANDLING
    // ========================================================================

    const handleInput = function(msg) {
        if (msg.type !== 'api') return;
        if (!msg.content.startsWith(CMD)) return;

        logDebug('Received command: ' + msg.content);

        const args = msg.content.substring(CMD.length).trim();
        const parts = args.split('|');
        const command = parts[0].trim().toLowerCase();

        logDebug('Command: ' + command);

        if (command === 'help' || command === '') {
            showHelp();
        } else if (command === 'test') {
            runTest();
        } else if (command === 'api') {
            checkAPICapabilities();
        } else if (command === 'set' && parts.length > 2) {
            // !npcimport set|CharName|property|value
            const charName = parts[1].trim();
            const property = parts[2].trim();
            const value = parts.length > 3 ? parts[3].trim() : '';
            testBeaconSet(charName, property, value);
        } else if (command === 'get' && parts.length > 2) {
            // !npcimport get|CharName|property
            const charName = parts[1].trim();
            const property = parts[2].trim();
            testBeaconGet(charName, property);
        } else if (command === 'check' && parts.length > 1) {
            const charName = parts.slice(1).join('|').trim();
            checkCharacter(charName);
        } else if (command === 'dump' && parts.length > 1) {
            const charName = parts.slice(1).join('|').trim();
            dumpCharacter(charName);
        } else if (command === 'integrants' && parts.length > 1) {
            const charName = parts.slice(1).join('|').trim();
            dumpIntegrants(charName);
        } else if (command === 'dumptype' && parts.length > 2) {
            // !npcimport dumptype|CharName|TypeName
            const charName = parts[1].trim();
            const typeName = parts[2].trim();
            dumpIntegrantType(charName, typeName);
        } else if (command === 'update' && parts.length > 1) {
            const charName = parts.slice(1).join('|').trim();
            updateCharacter(charName);
        } else if (command === 'beacon' && parts.length > 1) {
            const charName = parts.slice(1).join('|').trim();
            updateCharacterBeacon(charName);
        } else if (command === 'recreate' && parts.length > 1) {
            const charName = parts.slice(1).join('|').trim();
            updateCharacterRecreate(charName);
        } else {
            showError('Unknown command: ' + command + '. Use "' + CMD + ' help" for usage.');
        }
    };

    // ========================================================================
    // INITIALIZATION
    // ========================================================================

    const registerEventHandlers = function() {
        on('chat:message', handleInput);
        logDebug('Chat handler registered');
    };

    on('ready', function() {
        log('========================================');
        log(SCRIPT_NAME + ' v' + VERSION + ' loaded');
        log('Command: ' + CMD);
        log('========================================');
        registerEventHandlers();
    });

    return {
        // Expose for testing
        parseJson: parseJson,
        VERSION: VERSION
    };

}());
