-- DON'T PRESS THE BUTTON
-- RoundManager (Code 2) : le cerveau du jeu
-- Type : Script
-- Emplacement : ServerScriptService
--
-- 1. Détecte l'appui sur le bouton (une seule manche à la fois).
-- 2. Choisit une catastrophe et lance un compte à rebours de 15 secondes.
-- 3. Déclenche la catastrophe : météorites, inondation ou séisme.
-- 4. Repère les survivants et leur donne 10 pièces.
-- 5. Annonce la fin de la manche, nettoie la carte et réactive le bouton.
--
-- Les pièces sont provisoires : elles ne sont pas encore sauvegardées.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local TweenService = game:GetService("TweenService")
local Debris = game:GetService("Debris")
local Workspace = game:GetService("Workspace")

--------------------------------------------------------------------
-- RÉGLAGES : change ces valeurs pour équilibrer le jeu
--------------------------------------------------------------------
local COUNTDOWN_TIME = 15 -- secondes pour se mettre à l'abri
local INTERMISSION_TIME = 8 -- pause entre la fin d'une manche et le bouton
local SURVIVOR_REWARD = 10 -- pièces gagnées par chaque survivant
local MAP_HALF_SIZE = 140 -- les catastrophes frappent entre -140 et 140
local FLOOD_LEVEL = 16 -- hauteur maximale de l'eau (les toits sont plus hauts)

local BUTTON_COLOR = Color3.fromRGB(255, 25, 25)
local PRESSED_COLOR = Color3.fromRGB(90, 15, 15)

local random = Random.new()

--------------------------------------------------------------------
-- ÉTAT DU JEU partagé avec tous les joueurs (lu par GameUI)
-- On utilise des attributs : un joueur qui arrive en pleine manche voit
-- tout de suite le bon message.
--------------------------------------------------------------------
local gameState = ReplicatedStorage:FindFirstChild("GameState")
if not gameState then
	gameState = Instance.new("Folder")
	gameState.Name = "GameState"
	gameState.Parent = ReplicatedStorage
end

local function setStatus(message, hint, timerText)
	gameState:SetAttribute("Message", message)
	gameState:SetAttribute("Hint", hint or "")
	gameState:SetAttribute("TimerText", timerText or "")
end

local function showWaitingStatus()
	setStatus("PRESS THE BUTTON TO START!", "...or don't. Something terrible will happen.", "READY")
end

gameState:SetAttribute("Shaking", false)
showWaitingStatus()

-- Dossier qui contient tous les objets créés par les catastrophes.
local effectsFolder = Instance.new("Folder")
effectsFolder.Name = "DisasterEffects"
effectsFolder.Parent = Workspace

--------------------------------------------------------------------
-- PIÈCES (leaderstats)
--------------------------------------------------------------------
local function setupLeaderstats(player)
	if player:FindFirstChild("leaderstats") then
		return
	end

	local stats = Instance.new("Folder")
	stats.Name = "leaderstats"

	local coins = Instance.new("IntValue")
	coins.Name = "Coins"
	coins.Value = 0
	coins.Parent = stats

	stats.Parent = player
end

Players.PlayerAdded:Connect(setupLeaderstats)
for _, player in ipairs(Players:GetPlayers()) do
	setupLeaderstats(player)
end

local function addCoins(player, amount)
	local stats = player:FindFirstChild("leaderstats")
	local coins = stats and stats:FindFirstChild("Coins")
	if coins then
		coins.Value = coins.Value + amount
	end
end

--------------------------------------------------------------------
-- OUTILS
--------------------------------------------------------------------

-- Renvoie humanoid, rootPart, character si le joueur est vivant.
local function getAliveHumanoid(player)
	local character = player.Character
	if not character then
		return nil
	end

	local humanoid = character:FindFirstChildOfClass("Humanoid")
	local root = character:FindFirstChild("HumanoidRootPart")
	if humanoid and root and humanoid.Health > 0 then
		return humanoid, root, character
	end
	return nil
end

local function damagePlayersNear(position, radius, damage)
	for _, player in ipairs(Players:GetPlayers()) do
		local humanoid, root = getAliveHumanoid(player)
		if humanoid and (root.Position - position).Magnitude <= radius then
			humanoid:TakeDamage(damage) -- respecte le ForceField du spawn
		end
	end
end

local function randomMapXZ()
	return random:NextNumber(-MAP_HALF_SIZE, MAP_HALF_SIZE), random:NextNumber(-MAP_HALF_SIZE, MAP_HALF_SIZE)
end

-- Point au hasard, parfois près d'un joueur pour garder la pression.
local function pickTargetXZ(chanceNearPlayer)
	if random:NextNumber() < chanceNearPlayer then
		local positions = {}
		for _, player in ipairs(Players:GetPlayers()) do
			local humanoid, root = getAliveHumanoid(player)
			if humanoid then
				table.insert(positions, root.Position)
			end
		end

		if #positions > 0 then
			local target = positions[random:NextInteger(1, #positions)]
			return target.X + random:NextNumber(-12, 12), target.Z + random:NextNumber(-12, 12)
		end
	end
	return randomMapXZ()
end

-- Trouve la surface (sol ou toit) sous un point, en ignorant les joueurs.
local function findSurface(x, z)
	local ignore = { effectsFolder }
	for _, player in ipairs(Players:GetPlayers()) do
		if player.Character then
			table.insert(ignore, player.Character)
		end
	end

	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Exclude
	params.FilterDescendantsInstances = ignore

	local result = Workspace:Raycast(Vector3.new(x, 300, z), Vector3.new(0, -400, 0), params)
	if result then
		return result.Position
	end
	return Vector3.new(x, 0, z)
end

local function dustPuff(position)
	local holder = Instance.new("Part")
	holder.Name = "Dust"
	holder.Size = Vector3.new(1, 1, 1)
	holder.Position = position
	holder.Anchored = true
	holder.CanCollide = false
	holder.CanQuery = false
	holder.CanTouch = false
	holder.Transparency = 1
	holder.Parent = effectsFolder

	local smoke = Instance.new("Smoke")
	smoke.Color = Color3.fromRGB(150, 140, 130)
	smoke.Opacity = 0.4
	smoke.RiseVelocity = 3
	smoke.Size = 6
	smoke.Parent = holder

	task.delay(0.6, function()
		smoke.Enabled = false
	end)
	Debris:AddItem(holder, 4)
end

-- Fait tomber un objet du ciel vers "impact", avec un cercle rouge
-- d'avertissement au sol. Les joueurs dans le cercle prennent des dégâts.
local function dropFromSky(ctx, impact, options)
	local marker = Instance.new("Part")
	marker.Name = "Warning"
	marker.Shape = Enum.PartType.Cylinder
	marker.Size = Vector3.new(0.2, options.Radius * 2, options.Radius * 2)
	marker.CFrame = CFrame.new(impact + Vector3.new(0, 0.15, 0)) * CFrame.Angles(0, 0, math.rad(90))
	marker.Anchored = true
	marker.CanCollide = false
	marker.CanQuery = false
	marker.CanTouch = false
	marker.Material = Enum.Material.Neon
	marker.Color = Color3.fromRGB(255, 40, 40)
	marker.Transparency = 0.45
	marker.Parent = ctx.Folder

	local object = options.Object
	object.Anchored = true
	object.CanCollide = false
	object.CanQuery = false
	object.CanTouch = false
	object.Position = impact + options.StartOffset
	object.Parent = ctx.Folder

	local fall = TweenService:Create(
		object,
		TweenInfo.new(options.FallTime, Enum.EasingStyle.Quad, Enum.EasingDirection.In),
		{ Position = impact }
	)
	fall:Play()
	task.wait(options.FallTime)

	marker:Destroy()

	-- La manche est terminée pendant la chute : pas de dégâts.
	if not ctx.Active then
		object:Destroy()
		return
	end

	damagePlayersNear(impact, options.Radius + 2, options.Damage)
	if options.OnImpact then
		options.OnImpact(object, impact)
	end
end

--------------------------------------------------------------------
-- CATASTROPHE 1 : MÉTÉORITES
--------------------------------------------------------------------
local function startMeteors(ctx)
	task.spawn(function()
		while ctx.Active do
			local x, z = pickTargetXZ(0.4)
			local impact = findSurface(x, z)
			local size = random:NextNumber(4, 8)

			local meteor = Instance.new("Part")
			meteor.Name = "Meteor"
			meteor.Shape = Enum.PartType.Ball
			meteor.Size = Vector3.new(size, size, size)
			meteor.Material = Enum.Material.CrackedLava
			meteor.Color = Color3.fromRGB(255, 110, 40)

			local fire = Instance.new("Fire")
			fire.Size = size * 1.5
			fire.Heat = 15
			fire.Parent = meteor

			local light = Instance.new("PointLight")
			light.Color = Color3.fromRGB(255, 140, 60)
			light.Range = 20
			light.Brightness = 2
			light.Parent = meteor

			task.spawn(dropFromSky, ctx, impact, {
				Object = meteor,
				Radius = 10,
				Damage = 45,
				FallTime = 2,
				StartOffset = Vector3.new(random:NextNumber(-60, 60), 220, random:NextNumber(-60, 60)),
				OnImpact = function(object, position)
					local explosion = Instance.new("Explosion")
					explosion.Position = position
					explosion.BlastRadius = 10
					explosion.BlastPressure = 0 -- pas de projection
					explosion.DestroyJointRadiusPercent = 0 -- les dégâts sont gérés au-dessus
					explosion.ExplosionType = Enum.ExplosionType.NoCraters
					explosion.Parent = ctx.Folder
					object:Destroy()
				end,
			})

			task.wait(random:NextNumber(0.35, 0.7))
		end
	end)
end

--------------------------------------------------------------------
-- CATASTROPHE 2 : INONDATION
--------------------------------------------------------------------
local WATER_HEIGHT = 40
local WATER_LOW_Y = -1 - WATER_HEIGHT / 2 -- surface de l'eau juste sous le sol

local function startFlood(ctx)
	local water = Instance.new("Part")
	water.Name = "FloodWater"
	water.Size = Vector3.new(298, WATER_HEIGHT, 298) -- un peu moins que le sol (300)
	water.Position = Vector3.new(0, WATER_LOW_Y, 0)
	water.Anchored = true
	water.CanCollide = false
	water.CanQuery = false
	water.CanTouch = false
	water.Material = Enum.Material.Glass
	water.Color = Color3.fromRGB(40, 110, 160)
	water.Transparency = 0.35
	water.Parent = ctx.Folder
	ctx.Water = water

	local rise = TweenService:Create(
		water,
		TweenInfo.new(12, Enum.EasingStyle.Sine, Enum.EasingDirection.Out),
		{ Position = Vector3.new(0, FLOOD_LEVEL - WATER_HEIGHT / 2, 0) }
	)
	rise:Play()

	-- Noyade : la tête sous l'eau = dégâts toutes les 0,5 seconde.
	task.spawn(function()
		while ctx.Active and water.Parent do
			local waterTop = water.Position.Y + WATER_HEIGHT / 2
			for _, player in ipairs(Players:GetPlayers()) do
				local humanoid, _, character = getAliveHumanoid(player)
				local head = character and character:FindFirstChild("Head")
				if humanoid and head and head.Position.Y < waterTop then
					humanoid:TakeDamage(8)
				end
			end
			task.wait(0.5)
		end
	end)
end

local function stopFlood(ctx)
	local water = ctx.Water
	if water and water.Parent then
		TweenService:Create(water, TweenInfo.new(3), { Position = Vector3.new(0, WATER_LOW_Y, 0) }):Play()
	end
end

--------------------------------------------------------------------
-- CATASTROPHE 3 : SÉISME
--------------------------------------------------------------------
local function getBuildingBodies()
	local bodies = {}
	local city = Workspace:FindFirstChild("City")
	if city then
		for _, descendant in ipairs(city:GetDescendants()) do
			if descendant:IsA("BasePart") and descendant.Name == "BuildingBody" then
				table.insert(bodies, descendant)
			end
		end
	end
	return bodies
end

local function startEarthquake(ctx)
	gameState:SetAttribute("Shaking", true) -- la caméra tremble (GameUI)
	local bodies = getBuildingBodies()

	task.spawn(function()
		while ctx.Active do
			local x, z
			if #bodies > 0 and random:NextNumber() < 0.75 then
				-- Morceaux de façade qui tombent autour d'un bâtiment
				local body = bodies[random:NextInteger(1, #bodies)]
				local half = body.Size / 2
				local spread = 8
				x = body.Position.X + random:NextNumber(-half.X - spread, half.X + spread)
				z = body.Position.Z + random:NextNumber(-half.Z - spread, half.Z + spread)
			else
				x, z = pickTargetXZ(0.5)
			end

			local impact = findSurface(x, z)
			local chunkSize = random:NextNumber(2.5, 5)

			local chunk = Instance.new("Part")
			chunk.Name = "Debris"
			chunk.Size = Vector3.new(chunkSize, chunkSize * 0.7, chunkSize)
			chunk.Material = Enum.Material.Concrete
			chunk.Color = Color3.fromRGB(110, 108, 105)
			chunk.Orientation = Vector3.new(random:NextNumber(0, 360), random:NextNumber(0, 360), random:NextNumber(0, 360))

			task.spawn(dropFromSky, ctx, impact, {
				Object = chunk,
				Radius = 6,
				Damage = 30,
				FallTime = 1.4,
				StartOffset = Vector3.new(0, 60, 0),
				OnImpact = function(object, position)
					-- Les gravats restent au sol jusqu'à la fin de la manche.
					object.Position = position + Vector3.new(0, object.Size.Y / 2, 0)
					object.CanCollide = true
					dustPuff(position)
				end,
			})

			task.wait(random:NextNumber(0.15, 0.35))
		end
	end)
end

local function stopEarthquake(_ctx)
	gameState:SetAttribute("Shaking", false)
end

--------------------------------------------------------------------
-- LISTE DES CATASTROPHES
-- Pour en ajouter une : écris ses fonctions Start (et Stop si besoin)
-- puis ajoute une ligne dans ce tableau.
--------------------------------------------------------------------
local DISASTERS = {
	{
		Name = "METEOR SHOWER",
		Hint = "Dodge the red circles!",
		Duration = 25,
		Start = startMeteors,
	},
	{
		Name = "FLOOD",
		Hint = "Climb a ladder and get on a rooftop!",
		Duration = 30,
		Start = startFlood,
		Stop = stopFlood,
	},
	{
		Name = "EARTHQUAKE",
		Hint = "Stay away from the buildings!",
		Duration = 20,
		Start = startEarthquake,
		Stop = stopEarthquake,
	},
}

local lastDisaster = nil

-- Tirage au sort, sans répéter deux fois de suite la même catastrophe.
local function pickDisaster()
	local choices = {}
	for _, disaster in ipairs(DISASTERS) do
		if disaster ~= lastDisaster or #DISASTERS == 1 then
			table.insert(choices, disaster)
		end
	end

	local chosen = choices[random:NextInteger(1, #choices)]
	lastDisaster = chosen
	return chosen
end

--------------------------------------------------------------------
-- LA MANCHE
--------------------------------------------------------------------
local roundRunning = false
local currentContext = nil
local button = nil
local prompt = nil

local function setButtonPressed(pressed)
	if prompt then
		prompt.Enabled = not pressed
	end
	if button then
		button.Color = pressed and PRESSED_COLOR or BUTTON_COLOR
		button.Material = pressed and Enum.Material.SmoothPlastic or Enum.Material.Neon
	end
end

-- Liste des joueurs vivants au début de la catastrophe.
-- On retient leur personnage : s'ils meurent puis réapparaissent,
-- ce n'est plus le même personnage, donc ils ne comptent pas.
local function takeParticipantSnapshot()
	local snapshot = {}
	for _, player in ipairs(Players:GetPlayers()) do
		local humanoid, _, character = getAliveHumanoid(player)
		if humanoid then
			snapshot[player] = character
		end
	end
	return snapshot
end

local function findSurvivors(participants)
	local survivors = {}
	for player, character in pairs(participants) do
		local humanoid = character:FindFirstChildOfClass("Humanoid")
		local stillHere = player.Parent == Players
		if stillHere and player.Character == character and humanoid and humanoid.Health > 0 then
			table.insert(survivors, player)
		end
	end
	return survivors
end

local function runRound(presser)
	local disaster = pickDisaster()

	-- 1. Compte à rebours : les joueurs savent ce qui arrive et se préparent.
	for remaining = COUNTDOWN_TIME, 1, -1 do
		local hint = disaster.Hint
		if remaining > COUNTDOWN_TIME - 3 then
			hint = presser.DisplayName .. " pressed the button!"
		end
		setStatus(disaster.Name .. " INCOMING!", hint, remaining .. " SECONDS")
		task.wait(1)
	end

	-- 2. La catastrophe
	local participants = takeParticipantSnapshot()
	local ctx = { Folder = effectsFolder, Active = true }
	currentContext = ctx

	local started, startError = pcall(disaster.Start, ctx)
	if not started then
		warn("[RoundManager] Impossible de lancer " .. disaster.Name .. " : " .. tostring(startError))
	end

	for remaining = disaster.Duration, 1, -1 do
		setStatus(disaster.Name .. "!", disaster.Hint, "SURVIVE! " .. remaining)
		task.wait(1)
	end

	ctx.Active = false

	-- 3. Survivants et récompenses
	local survivors = findSurvivors(participants)
	for _, player in ipairs(survivors) do
		addCoins(player, SURVIVOR_REWARD)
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
	for remaining = INTERMISSION_TIME, 1, -1 do
		setStatus(
			"ROUND OVER! " .. result,
			"Survivors earned +" .. SURVIVOR_REWARD .. " coins",
			"BUTTON READY IN " .. remaining
		)
		task.wait(1)
	end
end

local function onButtonPressed(player)
	-- Verrou : si une manche tourne déjà, on ignore les autres appuis.
	-- Le verrou est posé avant toute attente, donc deux joueurs qui appuient
	-- au même moment ne peuvent pas lancer deux manches.
	if roundRunning then
		return
	end
	roundRunning = true
	setButtonPressed(true)

	local ok, roundError = pcall(runRound, player)
	if not ok then
		warn("[RoundManager] Erreur pendant la manche : " .. tostring(roundError))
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
end

--------------------------------------------------------------------
-- CONNEXION AU BOUTON
-- La ville est créée par CityGenerator : on attend qu'elle existe, et on
-- se reconnecte si elle est reconstruite.
--------------------------------------------------------------------
local function bindCity(city)
	local newButton = city:WaitForChild("Button", 30)
	local newPrompt = newButton and newButton:WaitForChild("ProximityPrompt", 30)
	if not newPrompt then
		warn("[RoundManager] Bouton introuvable dans City. CityGenerator est-il bien dans ServerScriptService ?")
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

Workspace.ChildAdded:Connect(function(child)
	if child.Name == "City" then
		task.spawn(bindCity, child)
	end
end)

local existingCity = Workspace:FindFirstChild("City")
if existingCity then
	task.spawn(bindCity, existingCity)
end
