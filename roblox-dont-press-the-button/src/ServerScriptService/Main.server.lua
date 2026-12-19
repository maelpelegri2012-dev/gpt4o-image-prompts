-- DON'T PRESS THE BUTTON
-- Main (Script, ServerScriptService)
-- Point de départ du serveur : démarre chaque système dans le bon ordre.
-- Toute la logique est dans le dossier Modules.

local modules = script.Parent:WaitForChild("Modules")

local CityGenerator = require(modules:WaitForChild("CityGenerator"))
local DataManager = require(modules:WaitForChild("DataManager"))
local ShopManager = require(modules:WaitForChild("ShopManager"))
local RoundManager = require(modules:WaitForChild("RoundManager"))

CityGenerator.build() -- 1. la ville
DataManager.init() -- 2. les sauvegardes (pièces, objets, statistiques)
ShopManager.init() -- 3. la boutique et les achats
RoundManager.init() -- 4. le bouton et les manches

print("DON'T PRESS THE BUTTON: SERVER READY")
