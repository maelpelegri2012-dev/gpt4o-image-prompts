-- DON'T PRESS THE BUTTON : tests automatiques
-- Exécuté dans un serveur Roblox par l'API Open Cloud "Luau Execution"
-- (commande : python3 tools/roblox.py test). Dans ce serveur, les scripts du
-- jeu ne démarrent pas tout seuls : on appelle les modules nous-mêmes.

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local ServerScriptService = game:GetService("ServerScriptService")
local ScriptContext = game:GetService("ScriptContext")
local Workspace = game:GetService("Workspace")

local results = {}
local failures = 0
local scriptErrors = {}

local function check(name, condition, detail)
	if condition then
		table.insert(results, "PASS " .. name)
	else
		failures = failures + 1
		table.insert(results, "FAIL " .. name .. (detail ~= nil and (" -> " .. tostring(detail)) or ""))
	end
end

ScriptContext.Error:Connect(function(message, trace)
	table.insert(scriptErrors, tostring(message) .. " | " .. tostring(trace))
end)

-- 1. Tous les modules se chargent
local modulesFolder = ServerScriptService:WaitForChild("Modules", 10)
check("Modules folder exists", modulesFolder ~= nil)

local M = {}
for _, name in ipairs({ "CityGenerator", "DataManager", "DamageService", "DisasterManager", "RoundManager", "ShopManager" }) do
	local ok, result = pcall(function()
		return require(modulesFolder:WaitForChild(name, 5))
	end)
	check("require " .. name, ok, result)
	M[name] = ok and result or nil
end

local okConfig, ShopConfig = pcall(function()
	return require(ReplicatedStorage:WaitForChild("ShopConfig"))
end)
check("require ShopConfig", okConfig, ShopConfig)
if okConfig then
	check("shop has 5 items", #ShopConfig.Items == 5, #ShopConfig.Items)
	for _, item in ipairs(ShopConfig.Items) do
		local id = item.ProductId or item.PassId
		table.insert(results, "INFO " .. item.Key .. " id=" .. tostring(id))
	end
end

-- 2. La ville
if M.CityGenerator then
	local ok, city = pcall(M.CityGenerator.build)
	check("city builds", ok and city ~= nil, city)
	if ok and city then
		local buildings, ladders = 0, 0
		for _, child in ipairs(city:GetChildren()) do
			if child:IsA("Model") and child.Name:match("^Building_") then
				buildings = buildings + 1
				if child:FindFirstChild("Ladder") then
					ladders = ladders + 1
				end
			end
		end
		check("8 buildings", buildings == 8, buildings)
		check("8 ladders", ladders == 8, ladders)
		local buttonPart = city:FindFirstChild("Button")
		check("button with prompt", buttonPart ~= nil and buttonPart:FindFirstChild("ProximityPrompt") ~= nil)
		check("spawn exists", city:FindFirstChild("CitySpawn") ~= nil)
	end
end

-- 3. Les reçus d'achat : jamais de doublon, rien de perdu si la sauvegarde échoue
if M.ShopManager and M.DataManager then
	local Decision = Enum.ProductPurchaseDecision
	local profile = { Data = M.DataManager.defaultData(), CanSave = true, Player = "test" }
	local saves = 0
	local function goodSave()
		saves = saves + 1
		return true
	end
	local function badSave()
		return false
	end

	local d1 = M.ShopManager.grantReceipt(profile, "Medkit", "receipt-A", goodSave)
	check("receipt granted", d1 == Decision.PurchaseGranted and profile.Data.Items.Medkit == 1, profile.Data.Items.Medkit)

	local d2 = M.ShopManager.grantReceipt(profile, "Medkit", "receipt-A", goodSave)
	check("same receipt not granted twice", d2 == Decision.PurchaseGranted and profile.Data.Items.Medkit == 1 and saves == 1)

	local d3 = M.ShopManager.grantReceipt(profile, "Shield", "receipt-B", badSave)
	check(
		"failed save is rolled back",
		d3 == Decision.NotProcessedYet and profile.Data.Items.Shield == 0 and table.find(profile.Data.Receipts, "receipt-B") == nil
	)

	for i = 1, 60 do
		M.ShopManager.grantReceipt(profile, "Medkit", "bulk-" .. i, goodSave)
	end
	check("receipt history stays small", #profile.Data.Receipts <= M.DataManager.MaxSavedReceipts, #profile.Data.Receipts)

	-- Pièces et objets sur un faux joueur
	local fakePlayer = {}
	M.DataManager.addTestProfile(fakePlayer)
	M.DataManager.addCoins(fakePlayer, 30)
	check("cannot overspend", M.DataManager.spendCoins(fakePlayer, 31) == false)
	check("can spend", M.DataManager.spendCoins(fakePlayer, 25) == true)
	check("cannot use missing item", M.DataManager.useItem(fakePlayer, "Shield") == false)
	M.DataManager.addItem(fakePlayer, "Shield", 1)
	check("can use owned item", M.DataManager.useItem(fakePlayer, "Shield") == true)
	M.DataManager.removeTestProfile(fakePlayer)
end

-- 4. Dégâts et bouclier sur un mannequin
if M.DamageService then
	local dummy = Instance.new("Model")
	dummy.Name = "TestDummy"
	local humanoid = Instance.new("Humanoid")
	humanoid.Parent = dummy
	dummy.Parent = Workspace

	M.DamageService.damage(humanoid, 30)
	check("damage applies", math.abs(humanoid.Health - 70) < 0.01, humanoid.Health)

	M.DamageService.protect(dummy, 5, "ShopShield")
	M.DamageService.damage(humanoid, 30)
	check("shield blocks damage", math.abs(humanoid.Health - 70) < 0.01, humanoid.Health)
	dummy:Destroy()
end

-- 5. Une manche courte de chaque catastrophe
if M.RoundManager and M.DisasterManager then
	M.RoundManager.init()
	task.wait(0.5)

	for _, disaster in ipairs(M.DisasterManager.List) do
		local ok, summary = pcall(M.RoundManager.playRound, "TestBot", {
			Disaster = disaster.Name,
			Countdown = 1,
			Duration = 4,
			Intermission = 1,
		})
		check("round " .. disaster.Name, ok and summary ~= nil and summary.Disaster == disaster.Name, summary)
	end

	local effects = Workspace:FindFirstChild("DisasterEffects")
	check("effects cleaned up", effects ~= nil and #effects:GetChildren() == 0, effects and #effects:GetChildren())

	local state = M.RoundManager.getGameState()
	check("back to waiting", state:GetAttribute("Message") == "PRESS THE BUTTON TO START!", state:GetAttribute("Message"))
	check("camera shake off", state:GetAttribute("Shaking") == false)

	local busy = nil
	task.spawn(function()
		busy = M.RoundManager.playRound("First", { Disaster = "FLOOD", Countdown = 1, Duration = 1, Intermission = 1 })
	end)
	task.wait(0.2)
	check("second press is ignored", M.RoundManager.playRound("Second", {}) == nil)
	task.wait(4)
	check("first round finished", busy ~= nil, busy)
end

task.wait(1)
check("no script errors", #scriptErrors == 0, table.concat(scriptErrors, " || "))

for _, line in ipairs(results) do
	print(line)
end
print(("%d checks, %d failed"):format(#results, failures))

return { failures = failures, results = results, errors = scriptErrors }
