-- DON'T PRESS THE BUTTON
-- RoundManager (ModuleScript, ServerScriptService > Modules) : le cerveau du jeu
--
-- 1. Détecte l'appui sur le bouton (une seule manche à la fois).
-- 2. Choisit une catastrophe et lance un compte à rebours de 15 secondes.
-- 3. Déclenche la catastrophe (voir DisasterManager).
-- 4. Repère les survivants et leur donne des pièces (x2 avec le pass 2x Coins).
-- 5. Annonce la fin de la manche, nettoie la carte et réactive le bouton.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Workspace = game:GetService("Workspace")

local DataManager = require(script.Parent:WaitForChild("DataManager"))
local DisasterManager = require(script.Parent:WaitForChild("DisasterManager"))

local RoundManager = {}

--------------------------------------------------------------------
-- RÉGLAGES : change ces valeurs pour équilibrer le jeu
--------------------------------------------------------------------
RoundManager.Settings = {
	CountdownTime = 15, -- secondes pour se mettre à l'abri
	IntermissionTime = 8, -- pause avant que le bouton soit de nouveau disponible
	SurvivorReward = 10, -- pièces gagnées par chaque survivant
}

local BUTTON_COLOR = Color3.fromRGB(255, 25, 25)
local PRESSED_COLOR = Color3.fromRGB(90, 15, 15)

local gameState = nil -- dossier ReplicatedStorage.GameState (lu par GameUI)
local effectsFolder = nil -- dossier Workspace.DisasterEffects
local roundRunning = false
local currentContext = nil
local button = nil
local prompt = nil

--------------------------------------------------------------------
-- ÉTAT DU JEU partagé avec tous les joueurs
-- On utilise des attributs : un joueur qui arrive en pleine manche voit
-- tout de suite le bon message.
--------------------------------------------------------------------
local function setStatus(message, hint, timerText)
	gameState:SetAttribute("Message", message)
	gameState:SetAttribute("Hint", hint or "")
	gameState:SetAttribute("TimerText", timerText or "")
end

local function showWaitingStatus()
	setStatus("PRESS THE BUTTON TO START!", "...or don't. Something terrible will happen.", "READY")
end

local function setButtonPressed(pressed)
	if prompt then
		prompt.Enabled = not pressed
	end
	if button then
		button.Color = pressed and PRESSED_COLOR or BUTTON_COLOR
		button.Material = pressed and Enum.Material.SmoothPlastic or Enum.Material.Neon
	end
end

--------------------------------------------------------------------
-- SURVIVANTS
-- On retient le personnage de chaque joueur au début de la catastrophe :
-- s'il meurt puis réapparaît, ce n'est plus le même personnage.
--------------------------------------------------------------------
local function takeParticipantSnapshot()
	local snapshot = {}
	for _, player in ipairs(Players:GetPlayers()) do
		local humanoid, _, character = DisasterManager.getAliveHumanoid(player)
		if humanoid then
			snapshot[player] = character
		end
	end
	return snapshot
end

local function isSurvivor(player, character)
	local humanoid = character:FindFirstChildOfClass("Humanoid")
	return player.Parent == Players and player.Character == character and humanoid ~= nil and humanoid.Health > 0
end

--------------------------------------------------------------------
-- LA MANCHE
-- options (pour les tests) : Disaster, Countdown, Duration, Intermission
--------------------------------------------------------------------
local function runRound(presserName, options)
	local settings = RoundManager.Settings
	local disaster = (options.Disaster and DisasterManager.get(options.Disaster)) or DisasterManager.pick()
	local countdown = options.Countdown or settings.CountdownTime
	local duration = options.Duration or disaster.Duration
	local intermission = options.Intermission or settings.IntermissionTime

	-- 1. Compte à rebours : les joueurs savent ce qui arrive et se préparent.
	for remaining = countdown, 1, -1 do
		local hint = disaster.Hint
		if remaining > countdown - 3 then
			hint = presserName .. " pressed the button!"
		end
		setStatus(disaster.Name .. " INCOMING!", hint, remaining .. " SECONDS")
		task.wait(1)
	end

	-- 2. La catastrophe
	local participants = takeParticipantSnapshot()
	local ctx = { Folder = effectsFolder, Active = true, State = gameState }
	currentContext = ctx

	local started, startError = pcall(disaster.Start, ctx)
	if not started then
		warn("[RoundManager] Impossible de lancer " .. disaster.Name .. " : " .. tostring(startError))
	end

	for remaining = duration, 1, -1 do
		setStatus(disaster.Name .. "!", disaster.Hint, "SURVIVE! " .. remaining)
		task.wait(1)
	end
	ctx.Active = false

	-- 3. Survivants et récompenses
	local survivors = {}
	for player, character in pairs(participants) do
		local survived = isSurvivor(player, character)
		if survived then
			table.insert(survivors, player)
			local multiplier = player:GetAttribute("Pass_DoubleCoins") and 2 or 1
			DataManager.addCoins(player, settings.SurvivorReward * multiplier)
		end
		DataManager.recordRound(player, survived)
	end

	if disaster.Stop then
		task.spawn(pcall, disaster.Stop, ctx)
	end

	local result
	if #survivors == 0 then
		result = "NOBODY SURVIVED!"
	elseif #survivors == 1 then
		result = survivors[1].DisplayName .. " SURVIVED!"
	else
		result = #survivors .. " SURVIVORS!"
	end

	-- 4. Fin de la manche
	for remaining = intermission, 1, -1 do
		setStatus(
			"ROUND OVER! " .. result,
			"Survivors earned +" .. settings.SurvivorReward .. " coins (x2 with the 2x Coins pass)",
			"BUTTON READY IN " .. remaining
		)
		task.wait(1)
	end

	return { Disaster = disaster.Name, Survivors = #survivors }
end

-- Lance une manche si aucune n'est en cours. Renvoie le résumé de la manche,
-- ou nil si une manche tournait déjà.
function RoundManager.playRound(presserName, options)
	-- Verrou posé avant toute attente : deux joueurs qui appuient au même
	-- moment ne peuvent pas lancer deux manches.
	if roundRunning then
		return nil
	end
	roundRunning = true
	setButtonPressed(true)

	local ok, summary = pcall(runRound, presserName, options or {})
	if not ok then
		warn("[RoundManager] Erreur pendant la manche : " .. tostring(summary))
	end

	-- Nettoyage, même si la manche a planté
	if currentContext then
		currentContext.Active = false
		currentContext = nil
	end
	gameState:SetAttribute("Shaking", false)
	effectsFolder:ClearAllChildren()

	setButtonPressed(false)
	showWaitingStatus()
	roundRunning = false

	if not ok then
		error(tostring(summary), 0)
	end
	return summary
end

local function onButtonPressed(player)
	local ok, err = pcall(RoundManager.playRound, player.DisplayName)
	if not ok then
		warn("[RoundManager] " .. tostring(err))
	end
end

--------------------------------------------------------------------
-- CONNEXION AU BOUTON
-- On se reconnecte automatiquement si la ville est reconstruite.
--------------------------------------------------------------------
local function bindCity(city)
	local newButton = city:WaitForChild("Button", 30)
	local newPrompt = newButton and newButton:WaitForChild("ProximityPrompt", 30)
	if not newPrompt then
		warn("[RoundManager] Bouton introuvable dans City.")
		return
	end
	if city.Parent ~= Workspace or newPrompt == prompt then
		return -- ville remplacée entre-temps, ou bouton déjà connecté
	end

	button = newButton
	prompt = newPrompt
	prompt.Triggered:Connect(onButtonPressed)
	setButtonPressed(roundRunning)
	print("ROUND MANAGER: READY")
end

function RoundManager.init()
	gameState = ReplicatedStorage:FindFirstChild("GameState")
	if not gameState then
		gameState = Instance.new("Folder")
		gameState.Name = "GameState"
		gameState.Parent = ReplicatedStorage
	end
	gameState:SetAttribute("Shaking", false)
	showWaitingStatus()

	effectsFolder = Workspace:FindFirstChild("DisasterEffects")
	if not effectsFolder then
		effectsFolder = Instance.new("Folder")
		effectsFolder.Name = "DisasterEffects"
		effectsFolder.Parent = Workspace
	end

	Workspace.ChildAdded:Connect(function(child)
		if child.Name == "City" then
			task.spawn(bindCity, child)
		end
	end)

	local existingCity = Workspace:FindFirstChild("City")
	if existingCity then
		task.spawn(bindCity, existingCity)
	end
end

function RoundManager.getGameState()
	return gameState
end

return RoundManager
