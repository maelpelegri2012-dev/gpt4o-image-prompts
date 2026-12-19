-- DON'T PRESS THE BUTTON
-- ShopManager (ModuleScript, ServerScriptService > Modules)
--
-- La boutique côté serveur. Tout est vérifié ici, jamais chez le joueur :
-- - achats en Robux des Developer Products (ProcessReceipt, sans doublon) ;
-- - Game Passes (Meteor Blaster, 2x Coins) ;
-- - achats avec les pièces gagnées en jeu (pour les joueurs gratuits) ;
-- - utilisation du Kit de soin et du Bouclier ;
-- - le Meteor Blaster.

local MarketplaceService = game:GetService("MarketplaceService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Workspace = game:GetService("Workspace")
local Debris = game:GetService("Debris")

local DataManager = require(script.Parent:WaitForChild("DataManager"))
local DamageService = require(script.Parent:WaitForChild("DamageService"))
local ShopConfig = require(ReplicatedStorage:WaitForChild("ShopConfig"))
local Remotes = require(ReplicatedStorage:WaitForChild("Remotes"))

local BLASTER_NAME = "Meteor Blaster"
local BLASTER_COOLDOWN = 1.2 -- secondes entre deux tirs
local BLASTER_RANGE = 160 -- distance de tir maximale
local REQUEST_COOLDOWN = 0.3 -- anti-spam des boutons

local Decision = Enum.ProductPurchaseDecision

local ShopManager = {}

local itemKeyByProductId = {}
local passKeyById = {}
for _, item in ipairs(ShopConfig.Items) do
	if item.ProductId and item.ProductId > 0 then
		itemKeyByProductId[item.ProductId] = item.Key
	end
	if item.PassId and item.PassId > 0 then
		passKeyById[item.PassId] = item.Key
	end
end

local lastRequest = {}
local lastShot = {}

local function notify(player, text, mood)
	if typeof(player) == "Instance" then
		Remotes.Notify:FireClient(player, text, mood or "Info")
	end
end

local function throttle(player)
	local now = os.clock()
	if lastRequest[player] and now - lastRequest[player] < REQUEST_COOLDOWN then
		return false
	end
	lastRequest[player] = now
	return true
end

--------------------------------------------------------------------
-- ACHATS EN ROBUX : DEVELOPER PRODUCTS
--------------------------------------------------------------------

-- Cœur du système, testable sans vrai joueur :
-- ajoute l'objet, mémorise le reçu, sauvegarde. Si la sauvegarde échoue,
-- on annule et on répond NotProcessedYet : Roblox réessaiera plus tard,
-- le joueur ne perd donc jamais ses Robux.
function ShopManager.grantReceipt(profile, itemKey, purchaseId, save)
	local data = profile.Data

	if table.find(data.Receipts, purchaseId) then
		return Decision.PurchaseGranted -- déjà donné : pas de doublon
	end

	data.Items[itemKey] = (data.Items[itemKey] or 0) + 1
	table.insert(data.Receipts, purchaseId)
	while #data.Receipts > DataManager.MaxSavedReceipts do
		table.remove(data.Receipts, 1)
	end

	if save(profile) then
		DataManager.sync(profile)
		return Decision.PurchaseGranted
	end

	data.Items[itemKey] = data.Items[itemKey] - 1
	local index = table.find(data.Receipts, purchaseId)
	if index then
		table.remove(data.Receipts, index)
	end
	return Decision.NotProcessedYet
end

function ShopManager.processReceipt(receipt)
	local itemKey = itemKeyByProductId[receipt.ProductId]
	if not itemKey then
		warn("[ShopManager] Produit inconnu : " .. tostring(receipt.ProductId) .. ". Vérifie ProductIds.json.")
		return Decision.NotProcessedYet
	end

	local player = Players:GetPlayerByUserId(receipt.PlayerId)
	if not player then
		return Decision.NotProcessedYet -- sera donné à sa prochaine visite
	end

	local profile = DataManager.waitForProfile(player, 15)
	if not profile or not profile.CanSave then
		return Decision.NotProcessedYet
	end

	local decision = ShopManager.grantReceipt(profile, itemKey, receipt.PurchaseId, DataManager.saveProfile)
	if decision == Decision.PurchaseGranted then
		local item = ShopConfig.getItem(itemKey)
		notify(player, "Thank you! +1 " .. item.Name, "Good")
	end
	return decision
end

--------------------------------------------------------------------
-- METEOR BLASTER (Game Pass)
-- Vise automatiquement la météorite ou le débris le plus proche :
-- facile sur téléphone, et ça protège aussi les autres joueurs.
--------------------------------------------------------------------
local function findBlasterTarget(origin)
	local effects = Workspace:FindFirstChild("DisasterEffects")
	if not effects then
		return nil
	end

	local best, bestDistance = nil, BLASTER_RANGE
	for _, object in ipairs(effects:GetChildren()) do
		if object:IsA("BasePart") and object:GetAttribute("Shootable") then
			local distance = (object.Position - origin).Magnitude
			if distance < bestDistance then
				best, bestDistance = object, distance
			end
		end
	end
	return best
end

local function showLaser(from, to)
	local distance = (to - from).Magnitude
	local laser = Instance.new("Part")
	laser.Name = "BlasterLaser"
	laser.Anchored = true
	laser.CanCollide = false
	laser.CanQuery = false
	laser.CanTouch = false
	laser.Material = Enum.Material.Neon
	laser.Color = Color3.fromRGB(80, 220, 255)
	laser.Size = Vector3.new(0.3, 0.3, distance)
	laser.CFrame = CFrame.lookAt(from, to) * CFrame.new(0, 0, -distance / 2)
	laser.Parent = Workspace
	Debris:AddItem(laser, 0.15)
end

local function createBlaster(player)
	local tool = Instance.new("Tool")
	tool.Name = BLASTER_NAME
	tool.ToolTip = "Shoot down the closest meteor"
	tool.CanBeDropped = false

	local handle = Instance.new("Part")
	handle.Name = "Handle"
	handle.Size = Vector3.new(0.6, 0.8, 2)
	handle.Material = Enum.Material.Neon
	handle.Color = Color3.fromRGB(60, 200, 255)
	handle.CanCollide = false
	handle.Massless = true
	handle.Parent = tool

	tool.Activated:Connect(function()
		local now = os.clock()
		if lastShot[player] and now - lastShot[player] < BLASTER_COOLDOWN then
			return
		end
		lastShot[player] = now

		local target = findBlasterTarget(handle.Position)
		if not target then
			notify(player, "Nothing to shoot right now.", "Info")
			return
		end

		showLaser(handle.Position, target.Position)

		local blast = Instance.new("Explosion")
		blast.Position = target.Position
		blast.BlastRadius = 4
		blast.BlastPressure = 0
		blast.DestroyJointRadiusPercent = 0
		blast.ExplosionType = Enum.ExplosionType.NoCraters
		blast.Parent = Workspace

		target:Destroy() -- son cercle d'avertissement disparaît avec lui
	end)

	return tool
end

local function giveBlaster(player)
	if not player:GetAttribute("Pass_Blaster") then
		return
	end

	local backpack = player:FindFirstChildOfClass("Backpack")
	local character = player.Character
	if not backpack then
		return
	end
	if backpack:FindFirstChild(BLASTER_NAME) or (character and character:FindFirstChild(BLASTER_NAME)) then
		return
	end

	createBlaster(player).Parent = backpack
end

--------------------------------------------------------------------
-- GAME PASSES
--------------------------------------------------------------------
local function grantPass(player, key)
	player:SetAttribute("Pass_" .. key, true)
	if key == "Blaster" then
		giveBlaster(player)
	end
end

local function checkPasses(player)
	for _, item in ipairs(ShopConfig.Items) do
		if item.PassId and item.PassId > 0 then
			local ok, owns = pcall(function()
				return MarketplaceService:UserOwnsGamePassAsync(player.UserId, item.PassId)
			end)
			if ok and owns then
				grantPass(player, item.Key)
			elseif not ok then
				warn("[ShopManager] Vérification du pass " .. item.Key .. " impossible : " .. tostring(owns))
			end
		end
	end
end

local function onPassPurchaseFinished(player, passId, purchased)
	local key = passKeyById[passId]
	if purchased and key then
		grantPass(player, key)
		notify(player, "Thank you! " .. ShopConfig.getItem(key).Name .. " unlocked forever.", "Good")
	end
end

--------------------------------------------------------------------
-- ACHATS AVEC LES PIÈCES ET UTILISATION DES OBJETS
--------------------------------------------------------------------
local function onBuyWithCoins(player, itemKey)
	if typeof(itemKey) ~= "string" or not throttle(player) then
		return
	end

	local item = ShopConfig.getItem(itemKey)
	if not item or item.Kind ~= "Consumable" or not item.CoinPrice then
		return
	end

	if not DataManager.getProfile(player) then
		notify(player, "Your data is still loading, try again.", "Bad")
	elseif DataManager.spendCoins(player, item.CoinPrice) then
		DataManager.addItem(player, item.Key, 1)
		notify(player, "+1 " .. item.Name .. "!", "Good")
	else
		notify(player, "Not enough coins! Survive to earn more.", "Bad")
	end
end

local function onUseItem(player, itemKey)
	if typeof(itemKey) ~= "string" or not throttle(player) then
		return
	end

	local character = player.Character
	local humanoid = character and character:FindFirstChildOfClass("Humanoid")
	if not humanoid or humanoid.Health <= 0 then
		return
	end

	if itemKey == "Medkit" then
		if humanoid.Health >= humanoid.MaxHealth then
			notify(player, "Your health is already full.", "Info")
		elseif DataManager.useItem(player, "Medkit") then
			humanoid.Health = humanoid.MaxHealth
			notify(player, "Healed!", "Good")
		else
			notify(player, "No Medkit left. Buy one in the shop!", "Bad")
		end
	elseif itemKey == "Shield" then
		if character:FindFirstChild("ShopShield") then
			notify(player, "Your shield is already on.", "Info")
		elseif DataManager.useItem(player, "Shield") then
			local seconds = ShopConfig.getItem("Shield").Duration or 8
			DamageService.protect(character, seconds, "ShopShield")
			notify(player, "Shield on for " .. seconds .. " seconds!", "Good")
		else
			notify(player, "No Shield left. Buy one in the shop!", "Bad")
		end
	elseif itemKey == "SecondChance" then
		notify(player, "Second Chance works by itself when you would die.", "Info")
	end
end

--------------------------------------------------------------------
-- DÉMARRAGE
--------------------------------------------------------------------
local function onPlayerAdded(player)
	player.CharacterAdded:Connect(function()
		player:WaitForChild("Backpack")
		giveBlaster(player)
	end)
	checkPasses(player)
end

function ShopManager.init()
	MarketplaceService.ProcessReceipt = ShopManager.processReceipt
	MarketplaceService.PromptGamePassPurchaseFinished:Connect(onPassPurchaseFinished)
	Remotes.BuyWithCoins.OnServerEvent:Connect(onBuyWithCoins)
	Remotes.UseItem.OnServerEvent:Connect(onUseItem)

	Players.PlayerAdded:Connect(onPlayerAdded)
	Players.PlayerRemoving:Connect(function(player)
		lastRequest[player] = nil
		lastShot[player] = nil
	end)
	for _, player in ipairs(Players:GetPlayers()) do
		task.spawn(onPlayerAdded, player)
	end
end

return ShopManager
