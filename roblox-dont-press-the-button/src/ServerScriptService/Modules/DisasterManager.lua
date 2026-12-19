-- DON'T PRESS THE BUTTON
-- DisasterManager (ModuleScript, ServerScriptService > Modules)
--
-- Les catastrophes : météorites, inondation, séisme.
-- Chaque catastrophe reçoit un "ctx" :
--   ctx.Folder : dossier où mettre tout ce qu'on crée (vidé en fin de manche)
--   ctx.Active : devient false quand la manche se termine
--   ctx.State  : dossier GameState (pour faire trembler les caméras)
--
-- Pour ajouter une catastrophe : écris ses fonctions start (et stop si
-- besoin), puis ajoute-la dans DisasterManager.List tout en bas.

local Players = game:GetService("Players")
local TweenService = game:GetService("TweenService")
local Debris = game:GetService("Debris")
local Workspace = game:GetService("Workspace")

local DamageService = require(script.Parent:WaitForChild("DamageService"))

local MAP_HALF_SIZE = 140 -- les catastrophes frappent entre -140 et 140
local FLOOD_LEVEL = 16 -- hauteur maximale de l'eau (le toit le plus bas est à 26)

local random = Random.new()

local DisasterManager = {}

--------------------------------------------------------------------
-- OUTILS
--------------------------------------------------------------------

-- Renvoie humanoid, rootPart, character si le joueur est vivant.
function DisasterManager.getAliveHumanoid(player)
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

local getAliveHumanoid = DisasterManager.getAliveHumanoid

local function damagePlayersNear(position, radius, damage)
	for _, player in ipairs(Players:GetPlayers()) do
		local humanoid, root = getAliveHumanoid(player)
		if humanoid and (root.Position - position).Magnitude <= radius then
			DamageService.damage(humanoid, damage)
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
local function findSurface(ctx, x, z)
	local ignore = { ctx.Folder }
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

local function dustPuff(ctx, position)
	local holder = Instance.new("Part")
	holder.Name = "Dust"
	holder.Size = Vector3.new(1, 1, 1)
	holder.Position = position
	holder.Anchored = true
	holder.CanCollide = false
	holder.CanQuery = false
	holder.CanTouch = false
	holder.Transparency = 1
	holder.Parent = ctx.Folder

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
-- L'objet porte l'attribut "Shootable" : le Meteor Blaster peut le détruire
-- (le cercle, rangé dans l'objet, disparaît avec lui).
local function dropFromSky(ctx, impact, options)
	local object = options.Object
	object.Anchored = true
	object.CanCollide = false
	object.CanQuery = false
	object.CanTouch = false
	object.Position = impact + options.StartOffset
	object:SetAttribute("Shootable", true)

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
	marker.Parent = object

	object.Parent = ctx.Folder

	local fall = TweenService:Create(
		object,
		TweenInfo.new(options.FallTime, Enum.EasingStyle.Quad, Enum.EasingDirection.In),
		{ Position = impact }
	)
	fall:Play()
	task.wait(options.FallTime)

	-- Détruit en vol par un Blaster, ou manche terminée : pas de dégâts.
	if not object.Parent or not ctx.Active then
		object:Destroy()
		return
	end

	object:SetAttribute("Shootable", false)
	marker:Destroy()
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
			local impact = findSurface(ctx, x, z)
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
					DamageService.damage(humanoid, 8)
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
	ctx.State:SetAttribute("Shaking", true) -- la caméra tremble (GameUI)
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

			local impact = findSurface(ctx, x, z)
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
					dustPuff(ctx, position)
				end,
			})

			task.wait(random:NextNumber(0.15, 0.35))
		end
	end)
end

local function stopEarthquake(ctx)
	ctx.State:SetAttribute("Shaking", false)
end

--------------------------------------------------------------------
-- LISTE DES CATASTROPHES
--------------------------------------------------------------------
DisasterManager.List = {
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

function DisasterManager.get(name)
	for _, disaster in ipairs(DisasterManager.List) do
		if disaster.Name == name then
			return disaster
		end
	end
	return nil
end

local lastDisaster = nil

-- Tirage au sort, sans répéter deux fois de suite la même catastrophe.
function DisasterManager.pick()
	local choices = {}
	for _, disaster in ipairs(DisasterManager.List) do
		if disaster ~= lastDisaster or #DisasterManager.List == 1 then
			table.insert(choices, disaster)
		end
	end

	local chosen = choices[random:NextInteger(1, #choices)]
	lastDisaster = chosen
	return chosen
end

return DisasterManager
