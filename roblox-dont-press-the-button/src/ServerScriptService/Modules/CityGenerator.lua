-- DON'T PRESS THE BUTTON
-- CityGenerator (ModuleScript, ServerScriptService > Modules)
--
-- Construit la ville : sol, routes, place centrale, bâtiments avec fenêtres
-- et échelles, lampadaires, bouton géant et spawn.
-- Tout est créé dans un dossier "City" qui n'est placé dans Workspace qu'à
-- la fin, pour que RoundManager trouve toujours une ville complète.
-- Appelé par Main : CityGenerator.build()

local Workspace = game:GetService("Workspace")
local Lighting = game:GetService("Lighting")

local CityGenerator = {}

function CityGenerator.build()
	local oldCity = Workspace:FindFirstChild("City")
	if oldCity then
		oldCity:Destroy()
	end

	local city = Instance.new("Folder")
	city.Name = "City"

	local function createPart(name, size, position, color, material, parent)
		local part = Instance.new("Part")
		part.Name = name
		part.Size = size
		part.Position = position
		part.Anchored = true
		part.Color = color
		part.Material = material or Enum.Material.Concrete
		part.TopSurface = Enum.SurfaceType.Smooth
		part.BottomSurface = Enum.SurfaceType.Smooth
		part.Parent = parent or city
		return part
	end

	--------------------------------------------------------------------
	-- Éclairage (rendu plus réaliste)
	--------------------------------------------------------------------
	Lighting.ClockTime = 15
	Lighting.Brightness = 2
	Lighting.OutdoorAmbient = Color3.fromRGB(120, 120, 130)

	if not Lighting:FindFirstChildOfClass("Atmosphere") then
		local atmosphere = Instance.new("Atmosphere")
		atmosphere.Density = 0.3
		atmosphere.Haze = 1
		atmosphere.Color = Color3.fromRGB(200, 205, 215)
		atmosphere.Parent = Lighting
	end

	--------------------------------------------------------------------
	-- Sol, routes et place centrale
	--------------------------------------------------------------------
	createPart(
		"CityGround",
		Vector3.new(300, 2, 300),
		Vector3.new(0, -1, 0),
		Color3.fromRGB(75, 110, 75),
		Enum.Material.Grass
	)

	createPart(
		"MainRoad",
		Vector3.new(32, 0.3, 300),
		Vector3.new(0, 0.15, 0),
		Color3.fromRGB(35, 35, 38),
		Enum.Material.Asphalt
	)

	createPart(
		"CrossRoad",
		Vector3.new(300, 0.3, 32),
		Vector3.new(0, 0.2, 0),
		Color3.fromRGB(35, 35, 38),
		Enum.Material.Asphalt
	)

	createPart(
		"CentralPlaza",
		Vector3.new(75, 0.5, 75),
		Vector3.new(0, 0.4, 0),
		Color3.fromRGB(125, 125, 125),
		Enum.Material.Concrete
	)

	--------------------------------------------------------------------
	-- Bâtiments
	-- {position du centre, taille}
	-- Les 4 bâtiments du bout des avenues ont été décalés : dans la première
	-- version, ils étaient posés au milieu des routes.
	--------------------------------------------------------------------
	local buildings = {
		{ Vector3.new(-65, 15, -65), Vector3.new(35, 30, 35) },
		{ Vector3.new(65, 20, -65), Vector3.new(35, 40, 35) },
		{ Vector3.new(-65, 18, 65), Vector3.new(35, 36, 35) },
		{ Vector3.new(65, 12, 65), Vector3.new(35, 24, 35) },
		{ Vector3.new(-115, 20, -45), Vector3.new(30, 40, 45) },
		{ Vector3.new(115, 15, 45), Vector3.new(30, 30, 45) },
		{ Vector3.new(-45, 25, -115), Vector3.new(45, 50, 30) },
		{ Vector3.new(45, 18, 115), Vector3.new(45, 36, 30) },
	}

	local WINDOW_COLOR = Color3.fromRGB(90, 180, 220)

	-- Fenêtres sur les quatre façades, un étage tous les 8 studs.
	local function addWindows(model, position, size)
		local floors = math.floor((size.Y - 6) / 8)
		local columnsX = math.max(1, math.floor(size.X / 10))
		local columnsZ = math.max(1, math.floor(size.Z / 10))

		for floor = 1, floors do
			local y = position.Y - size.Y / 2 + floor * 8

			-- Façades avant et arrière
			for column = 1, columnsX do
				local x = position.X - size.X / 2 + (column - 0.5) * (size.X / columnsX)
				for _, side in ipairs({ -1, 1 }) do
					local window = createPart(
						"Window",
						Vector3.new(5, 4, 0.3),
						Vector3.new(x, y, position.Z + side * (size.Z / 2 + 0.15)),
						WINDOW_COLOR,
						Enum.Material.Glass,
						model
					)
					window.Transparency = 0.3
				end
			end

			-- Façades gauche et droite
			for column = 1, columnsZ do
				local z = position.Z - size.Z / 2 + (column - 0.5) * (size.Z / columnsZ)
				for _, side in ipairs({ -1, 1 }) do
					local window = createPart(
						"Window",
						Vector3.new(0.3, 4, 5),
						Vector3.new(position.X + side * (size.X / 2 + 0.15), y, z),
						WINDOW_COLOR,
						Enum.Material.Glass,
						model
					)
					window.Transparency = 0.3
				end
			end
		end
	end

	-- Échelle (TrussPart) sur la façade tournée vers la place centrale.
	-- Indispensable pour monter sur les toits pendant une inondation.
	local function addLadder(model, position, size)
		local height = size.Y + 2 -- jusqu'en haut du toit
		local ladderPosition

		if math.abs(position.X) >= math.abs(position.Z) then
			local side = position.X > 0 and -1 or 1
			ladderPosition = Vector3.new(position.X + side * (size.X / 2 + 1), height / 2, position.Z)
		else
			local side = position.Z > 0 and -1 or 1
			ladderPosition = Vector3.new(position.X, height / 2, position.Z + side * (size.Z / 2 + 1))
		end

		local ladder = Instance.new("TrussPart")
		ladder.Name = "Ladder"
		ladder.Size = Vector3.new(2, height, 2)
		ladder.Position = ladderPosition
		ladder.Anchored = true
		ladder.Color = Color3.fromRGB(200, 160, 40)
		ladder.Material = Enum.Material.Metal
		ladder.Parent = model
	end

	for i, building in ipairs(buildings) do
		local position = building[1]
		local size = building[2]

		local model = Instance.new("Model")
		model.Name = "Building_" .. i
		model.Parent = city

		createPart(
			"BuildingBody",
			size,
			position,
			Color3.fromRGB(100 + (i % 3) * 20, 105, 115),
			Enum.Material.Concrete,
			model
		)

		createPart(
			"Roof",
			Vector3.new(size.X + 2, 2, size.Z + 2),
			position + Vector3.new(0, size.Y / 2 + 1, 0),
			Color3.fromRGB(40, 40, 45),
			Enum.Material.Metal,
			model
		)

		addWindows(model, position, size)
		addLadder(model, position, size)
	end

	--------------------------------------------------------------------
	-- Lampadaires le long des deux avenues
	--------------------------------------------------------------------
	local lamps = Instance.new("Folder")
	lamps.Name = "StreetLamps"
	lamps.Parent = city

	local function createLamp(x, z)
		createPart(
			"LampPole",
			Vector3.new(0.6, 14, 0.6),
			Vector3.new(x, 7, z),
			Color3.fromRGB(45, 45, 50),
			Enum.Material.Metal,
			lamps
		)

		local bulb = createPart(
			"LampBulb",
			Vector3.new(1.6, 1, 1.6),
			Vector3.new(x, 14.5, z),
			Color3.fromRGB(255, 225, 160),
			Enum.Material.Neon,
			lamps
		)

		local light = Instance.new("PointLight")
		light.Range = 24
		light.Brightness = 1.5
		light.Color = Color3.fromRGB(255, 220, 160)
		light.Parent = bulb
	end

	for _, distance in ipairs({ -100, -60, 60, 100 }) do
		createLamp(18, distance)
		createLamp(-18, distance)
		createLamp(distance, 18)
		createLamp(distance, -18)
	end

	--------------------------------------------------------------------
	-- Bouton géant
	--------------------------------------------------------------------
	createPart(
		"ButtonBase",
		Vector3.new(15, 3, 15),
		Vector3.new(0, 2.5, 0),
		Color3.fromRGB(35, 35, 35),
		Enum.Material.Metal
	)

	local button = createPart(
		"Button",
		Vector3.new(9, 3, 9),
		Vector3.new(0, 5.5, 0),
		Color3.fromRGB(255, 25, 25),
		Enum.Material.Neon
	)

	local prompt = Instance.new("ProximityPrompt")
	prompt.ActionText = "PRESS"
	prompt.ObjectText = "THE BUTTON"
	prompt.HoldDuration = 0.5
	prompt.MaxActivationDistance = 15
	prompt.RequiresLineOfSight = false
	prompt.Parent = button

	--------------------------------------------------------------------
	-- Spawn des joueurs
	--------------------------------------------------------------------
	local spawn = Instance.new("SpawnLocation")
	spawn.Name = "CitySpawn"
	spawn.Size = Vector3.new(8, 1, 8)
	spawn.Position = Vector3.new(0, 1, 35)
	spawn.Anchored = true
	spawn.Neutral = true
	spawn.Color = Color3.fromRGB(50, 200, 100)
	spawn.Parent = city

	-- La ville est complète : on la place dans le jeu.
	city.Parent = Workspace

	print("CITY GENERATOR: READY")

	return city
end

return CityGenerator
