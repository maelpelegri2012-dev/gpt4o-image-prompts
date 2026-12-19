-- DON'T PRESS THE BUTTON
-- DamageService (ModuleScript, ServerScriptService > Modules)
--
-- Tous les dégâts des catastrophes passent par ici. Cela permet :
-- - au Bouclier (ForceField) de protéger le joueur ;
-- - à la Seconde chance de sauver le joueur d'un coup mortel.

local Players = game:GetService("Players")
local Debris = game:GetService("Debris")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local DataManager = require(script.Parent:WaitForChild("DataManager"))
local Remotes = require(ReplicatedStorage:WaitForChild("Remotes"))

local SECOND_CHANCE_PROTECTION = 3 -- secondes d'invincibilité après avoir été sauvé

local DamageService = {}

-- Protège un personnage pendant "seconds" secondes (bulle visible).
function DamageService.protect(character, seconds, name)
	local shield = Instance.new("ForceField")
	shield.Name = name or "ShopShield"
	shield.Visible = true
	shield.Parent = character
	Debris:AddItem(shield, seconds)
	return shield
end

-- Inflige des dégâts. Renvoie true si le joueur a été touché.
function DamageService.damage(humanoid, amount)
	if not humanoid or humanoid.Health <= 0 then
		return false
	end

	local character = humanoid.Parent
	if character and character:FindFirstChildOfClass("ForceField") then
		return false -- bouclier, seconde chance ou protection du spawn
	end

	local player = character and Players:GetPlayerFromCharacter(character)
	if player and amount >= humanoid.Health and DataManager.useItem(player, "SecondChance") then
		humanoid.Health = humanoid.MaxHealth
		DamageService.protect(character, SECOND_CHANCE_PROTECTION, "SecondChanceShield")
		Remotes.Notify:FireClient(player, "SECOND CHANCE! You are still in the game.", "Good")
		return false
	end

	humanoid:TakeDamage(amount)
	return true
end

return DamageService
