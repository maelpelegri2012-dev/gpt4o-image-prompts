-- DON'T PRESS THE BUTTON
-- DataManager (ModuleScript, ServerScriptService > Modules)
--
-- Sauvegarde, pour chaque joueur : pièces, objets achetés, statistiques et
-- reçus d'achat (pour ne jamais donner deux fois le même achat).
-- Les données sont chargées à l'arrivée, sauvegardées toutes les 90 s,
-- au départ du joueur et à la fermeture du serveur.
--
-- Si le chargement échoue, on ne sauvegarde JAMAIS par-dessus les anciennes
-- données : le joueur joue normalement, mais cette session n'est pas gardée.

local DataStoreService = game:GetService("DataStoreService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local ShopConfig = require(ReplicatedStorage:WaitForChild("ShopConfig"))

local STORE_NAME = "PlayerData_v1"
local AUTOSAVE_INTERVAL = 90
local LOAD_ATTEMPTS = 3
local MAX_SAVED_RECEIPTS = 50

local DataManager = {}
DataManager.MaxSavedReceipts = MAX_SAVED_RECEIPTS

local profiles = {} -- [player] = profil
local changedEvent = Instance.new("BindableEvent")
DataManager.Changed = changedEvent.Event -- (player)

local store = nil

--------------------------------------------------------------------
-- Données par défaut d'un nouveau joueur
--------------------------------------------------------------------
function DataManager.defaultData()
	local items = {}
	for _, item in ipairs(ShopConfig.Items) do
		if item.Kind == "Consumable" then
			items[item.Key] = 0
		end
	end

	return {
		Coins = 0,
		Items = items,
		Stats = { Survived = 0, Rounds = 0 },
		Receipts = {},
	}
end

-- Ajoute les champs manquants (utile quand on ajoute un nouvel objet).
local function reconcile(data, template)
	for key, value in pairs(template) do
		if data[key] == nil then
			data[key] = value
		elseif type(value) == "table" and type(data[key]) == "table" and key ~= "Receipts" then
			reconcile(data[key], value)
		end
	end
	return data
end

local function getStore()
	if store == nil then
		local ok, result = pcall(function()
			return DataStoreService:GetDataStore(STORE_NAME)
		end)
		if ok then
			store = result
		else
			store = false
			warn("[DataManager] DataStores indisponibles : " .. tostring(result))
		end
	end
	return store or nil
end

--------------------------------------------------------------------
-- Affichage : classement (leaderstats) et attributs lus par l'interface
--------------------------------------------------------------------
local function createLeaderstats(player)
	if player:FindFirstChild("leaderstats") then
		return
	end

	local stats = Instance.new("Folder")
	stats.Name = "leaderstats"

	local coins = Instance.new("IntValue")
	coins.Name = "Coins"
	coins.Parent = stats

	local survived = Instance.new("IntValue")
	survived.Name = "Survived"
	survived.Parent = stats

	stats.Parent = player
end

function DataManager.sync(profile)
	local player = profile.Player
	if typeof(player) ~= "Instance" then
		return -- profil de test
	end

	local stats = player:FindFirstChild("leaderstats")
	if stats then
		local coins = stats:FindFirstChild("Coins")
		local survived = stats:FindFirstChild("Survived")
		if coins then
			coins.Value = profile.Data.Coins
		end
		if survived then
			survived.Value = profile.Data.Stats.Survived
		end
	end

	for key, count in pairs(profile.Data.Items) do
		player:SetAttribute("Item_" .. key, count)
	end

	changedEvent:Fire(player)
end

--------------------------------------------------------------------
-- Chargement et sauvegarde
--------------------------------------------------------------------
local function loadData(key)
	local dataStore = getStore()
	if not dataStore then
		return nil, "DataStores indisponibles"
	end

	local lastError = nil
	for attempt = 1, LOAD_ATTEMPTS do
		local ok, result = pcall(function()
			return dataStore:GetAsync(key)
		end)
		if ok then
			return reconcile(result or DataManager.defaultData(), DataManager.defaultData()), nil
		end
		lastError = result
		task.wait(attempt * 2)
	end
	return nil, tostring(lastError)
end

function DataManager.saveProfile(profile)
	if not profile.CanSave then
		return false
	end

	local dataStore = getStore()
	if not dataStore then
		return false
	end

	local ok, err = pcall(function()
		dataStore:UpdateAsync(profile.Key, function()
			return profile.Data
		end)
	end)
	if not ok then
		warn("[DataManager] Échec de sauvegarde pour " .. profile.Key .. " : " .. tostring(err))
	end
	return ok
end

local function onPlayerAdded(player)
	createLeaderstats(player)

	local profile = {
		Player = player,
		Key = "player_" .. player.UserId,
		Data = DataManager.defaultData(),
		Loaded = false,
		CanSave = false,
	}
	profiles[player] = profile

	local data, err = loadData(profile.Key)
	if player.Parent ~= Players then
		profiles[player] = nil -- le joueur est déjà parti
		return
	end

	if data then
		profile.Data = data
		profile.CanSave = true
	else
		warn("[DataManager] Données non chargées pour " .. player.Name .. " (" .. err .. ") : cette session ne sera pas sauvegardée.")
		player:SetAttribute("DataWarning", true)
	end

	profile.Loaded = true
	DataManager.sync(profile)
end

local function onPlayerRemoving(player)
	local profile = profiles[player]
	if profile and profile.Loaded then
		DataManager.saveProfile(profile)
	end
	profiles[player] = nil
end

function DataManager.init()
	Players.PlayerAdded:Connect(onPlayerAdded)
	Players.PlayerRemoving:Connect(onPlayerRemoving)
	for _, player in ipairs(Players:GetPlayers()) do
		task.spawn(onPlayerAdded, player)
	end

	-- Sauvegarde automatique
	task.spawn(function()
		while true do
			task.wait(AUTOSAVE_INTERVAL)
			for _, profile in pairs(profiles) do
				if profile.Loaded then
					task.spawn(DataManager.saveProfile, profile)
				end
			end
		end
	end)

	-- Fermeture du serveur : on sauvegarde tout le monde (25 s maximum)
	game:BindToClose(function()
		local pending = 0
		for _, profile in pairs(profiles) do
			if profile.Loaded then
				pending = pending + 1
				task.spawn(function()
					DataManager.saveProfile(profile)
					pending = pending - 1
				end)
			end
		end

		local deadline = os.clock() + 25
		while pending > 0 and os.clock() < deadline do
			task.wait(0.1)
		end
	end)
end

--------------------------------------------------------------------
-- Fonctions utilisées par les autres systèmes
--------------------------------------------------------------------
function DataManager.getProfile(player)
	local profile = profiles[player]
	if profile and profile.Loaded then
		return profile
	end
	return nil
end

function DataManager.waitForProfile(player, timeout)
	local deadline = os.clock() + (timeout or 15)
	while os.clock() < deadline do
		local profile = DataManager.getProfile(player)
		if profile then
			return profile
		end
		if player.Parent ~= Players then
			return nil
		end
		task.wait(0.2)
	end
	return nil
end

function DataManager.addCoins(player, amount)
	local profile = DataManager.getProfile(player)
	if not profile then
		return false
	end
	profile.Data.Coins = profile.Data.Coins + amount
	DataManager.sync(profile)
	return true
end

-- Retire des pièces si le joueur en a assez. Renvoie true si c'est fait.
function DataManager.spendCoins(player, amount)
	local profile = DataManager.getProfile(player)
	if not profile or profile.Data.Coins < amount then
		return false
	end
	profile.Data.Coins = profile.Data.Coins - amount
	DataManager.sync(profile)
	return true
end

function DataManager.getItemCount(player, key)
	local profile = DataManager.getProfile(player)
	return profile and profile.Data.Items[key] or 0
end

function DataManager.addItem(player, key, amount)
	local profile = DataManager.getProfile(player)
	if not profile then
		return false
	end
	profile.Data.Items[key] = (profile.Data.Items[key] or 0) + (amount or 1)
	DataManager.sync(profile)
	return true
end

-- Consomme un objet. Renvoie true si le joueur en avait un.
function DataManager.useItem(player, key)
	local profile = DataManager.getProfile(player)
	if not profile or (profile.Data.Items[key] or 0) <= 0 then
		return false
	end
	profile.Data.Items[key] = profile.Data.Items[key] - 1
	DataManager.sync(profile)
	return true
end

function DataManager.recordRound(player, survived)
	local profile = DataManager.getProfile(player)
	if not profile then
		return
	end
	profile.Data.Stats.Rounds = profile.Data.Stats.Rounds + 1
	if survived then
		profile.Data.Stats.Survived = profile.Data.Stats.Survived + 1
	end
	DataManager.sync(profile)
end

-- Pour les tests automatiques uniquement : un profil sans sauvegarde.
function DataManager.addTestProfile(fakePlayer)
	local profile = {
		Player = fakePlayer,
		Key = "test",
		Data = DataManager.defaultData(),
		Loaded = true,
		CanSave = false,
	}
	profiles[fakePlayer] = profile
	return profile
end

function DataManager.removeTestProfile(fakePlayer)
	profiles[fakePlayer] = nil
end

return DataManager
