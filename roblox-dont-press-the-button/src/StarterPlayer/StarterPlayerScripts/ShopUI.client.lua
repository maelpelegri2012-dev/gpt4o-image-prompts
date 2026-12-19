-- DON'T PRESS THE BUTTON
-- ShopUI (LocalScript, StarterPlayer > StarterPlayerScripts)
--
-- - Barre à gauche : bouton SHOP + objets utilisables (avec leur nombre).
-- - Fenêtre de boutique : chaque objet s'achète avec des pièces OU des Robux.
-- - Petits messages (notifications) envoyés par le serveur.
-- Prévu pour être utilisable au doigt sur téléphone.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local MarketplaceService = game:GetService("MarketplaceService")
local TweenService = game:GetService("TweenService")

local player = Players.LocalPlayer
local ShopConfig = require(ReplicatedStorage:WaitForChild("ShopConfig"))
local Remotes = require(ReplicatedStorage:WaitForChild("Remotes"))

local DARK = Color3.fromRGB(18, 20, 26)
local CARD = Color3.fromRGB(30, 33, 42)
local RED = Color3.fromRGB(220, 40, 40)
local GOLD = Color3.fromRGB(255, 210, 60)
local GREEN = Color3.fromRGB(60, 190, 110)
local WHITE = Color3.fromRGB(255, 255, 255)
local GREY = Color3.fromRGB(185, 190, 200)

local gui = Instance.new("ScreenGui")
gui.Name = "ShopHUD"
gui.ResetOnSpawn = false
gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
gui.DisplayOrder = 5 -- au-dessus du bandeau principal
gui.Parent = player:WaitForChild("PlayerGui")

--------------------------------------------------------------------
-- Petits outils pour créer l'interface
--------------------------------------------------------------------
local function round(instance, radius)
	local corner = Instance.new("UICorner")
	corner.CornerRadius = UDim.new(0, radius or 10)
	corner.Parent = instance
end

local function outline(instance, color, thickness)
	local stroke = Instance.new("UIStroke")
	stroke.Color = color or RED
	stroke.Thickness = thickness or 2
	stroke.ApplyStrokeMode = Enum.ApplyStrokeMode.Border
	stroke.Parent = instance
end

local function label(parent, text, size, position, color, font)
	local textLabel = Instance.new("TextLabel")
	textLabel.BackgroundTransparency = 1
	textLabel.Size = size
	textLabel.Position = position
	textLabel.Text = text
	textLabel.TextColor3 = color or WHITE
	textLabel.Font = font or Enum.Font.GothamBold
	textLabel.TextScaled = true
	textLabel.Parent = parent
	return textLabel
end

local function button(parent, text, size, position, color)
	local textButton = Instance.new("TextButton")
	textButton.AutoButtonColor = true
	textButton.Size = size
	textButton.Position = position
	textButton.BackgroundColor3 = color
	textButton.Text = text
	textButton.TextColor3 = WHITE
	textButton.Font = Enum.Font.GothamBlack
	textButton.TextScaled = true
	textButton.Parent = parent
	round(textButton, 8)

	local padding = Instance.new("UIPadding")
	padding.PaddingTop = UDim.new(0, 4)
	padding.PaddingBottom = UDim.new(0, 4)
	padding.PaddingLeft = UDim.new(0, 4)
	padding.PaddingRight = UDim.new(0, 4)
	padding.Parent = textButton

	-- Petit effet quand on appuie
	local scale = Instance.new("UIScale")
	scale.Parent = textButton
	textButton.MouseButton1Down:Connect(function()
		TweenService:Create(scale, TweenInfo.new(0.08), { Scale = 0.92 }):Play()
	end)
	textButton.MouseButton1Up:Connect(function()
		TweenService:Create(scale, TweenInfo.new(0.12), { Scale = 1 }):Play()
	end)
	textButton.MouseLeave:Connect(function()
		scale.Scale = 1
	end)

	return textButton
end

local purchaseSound = Instance.new("Sound")
purchaseSound.SoundId = "rbxasset://sounds/electronicpingshort.wav"
purchaseSound.Volume = 0.6
purchaseSound.Parent = gui

--------------------------------------------------------------------
-- Notifications
--------------------------------------------------------------------
local toast = Instance.new("TextLabel")
toast.Name = "Toast"
toast.AnchorPoint = Vector2.new(0.5, 0)
toast.Position = UDim2.new(0.5, 0, 0, 158)
toast.Size = UDim2.new(0, 380, 0, 40)
toast.BackgroundColor3 = DARK
toast.TextColor3 = WHITE
toast.Font = Enum.Font.GothamBold
toast.TextScaled = true
toast.Visible = false
toast.ZIndex = 20
toast.Parent = gui
round(toast, 10)
outline(toast, RED, 2)

local toastPadding = Instance.new("UIPadding")
toastPadding.PaddingLeft = UDim.new(0, 10)
toastPadding.PaddingRight = UDim.new(0, 10)
toastPadding.PaddingTop = UDim.new(0, 6)
toastPadding.PaddingBottom = UDim.new(0, 6)
toastPadding.Parent = toast

local toastId = 0
local MOOD_COLORS = { Good = GREEN, Bad = RED, Info = GOLD }

local function showToast(text, mood)
	toastId = toastId + 1
	local myId = toastId

	toast.Text = text
	toast:FindFirstChildOfClass("UIStroke").Color = MOOD_COLORS[mood] or GOLD
	toast.Visible = true
	toast.TextTransparency = 0
	toast.BackgroundTransparency = 0.05

	if mood == "Good" then
		purchaseSound:Play()
	end

	task.delay(3, function()
		if myId ~= toastId then
			return -- un nouveau message a remplacé celui-ci
		end
		local fade = TweenService:Create(toast, TweenInfo.new(0.4), { TextTransparency = 1, BackgroundTransparency = 1 })
		fade:Play()
		fade.Completed:Wait()
		if myId == toastId then
			toast.Visible = false
		end
	end)
end

Remotes.Notify.OnClientEvent:Connect(showToast)

--------------------------------------------------------------------
-- Barre de gauche : SHOP + objets
--------------------------------------------------------------------
local sideBar = Instance.new("Frame")
sideBar.Name = "SideBar"
sideBar.AnchorPoint = Vector2.new(0, 0.5)
sideBar.Position = UDim2.new(0, 10, 0.42, 0)
sideBar.Size = UDim2.new(0, 56, 0, 4 * 56 + 3 * 6)
sideBar.BackgroundTransparency = 1
sideBar.Parent = gui

local sideLayout = Instance.new("UIListLayout")
sideLayout.Padding = UDim.new(0, 6)
sideLayout.SortOrder = Enum.SortOrder.LayoutOrder
sideLayout.Parent = sideBar

local shopButton = button(sideBar, "🛒\nSHOP", UDim2.new(0, 56, 0, 56), UDim2.new(), RED)
shopButton.LayoutOrder = 0

local quickButtons = {}
for index, item in ipairs(ShopConfig.Items) do
	if item.Kind == "Consumable" then
		local quick = button(sideBar, item.Icon, UDim2.new(0, 56, 0, 56), UDim2.new(), DARK)
		quick.LayoutOrder = index
		outline(quick, GREY, 1.5)

		local count = Instance.new("TextLabel")
		count.Name = "Count"
		count.AnchorPoint = Vector2.new(1, 1)
		count.Position = UDim2.new(1, 4, 1, 4)
		count.Size = UDim2.new(0, 24, 0, 24)
		count.BackgroundColor3 = RED
		count.TextColor3 = WHITE
		count.Font = Enum.Font.GothamBlack
		count.TextScaled = true
		count.Text = "0"
		count.ZIndex = 3
		count.Parent = quick
		round(count, 12)

		quick.Activated:Connect(function()
			Remotes.UseItem:FireServer(item.Key)
		end)

		quickButtons[item.Key] = quick
	end
end

--------------------------------------------------------------------
-- Fenêtre de boutique
--------------------------------------------------------------------
local window = Instance.new("Frame")
window.Name = "ShopWindow"
window.AnchorPoint = Vector2.new(0.5, 0.5)
window.Position = UDim2.new(0.5, 0, 0.55, 0)
window.Size = UDim2.new(0.62, 0, 0.72, 0)
window.BackgroundColor3 = DARK
window.Visible = false
window.ZIndex = 10
window.Parent = gui
round(window, 16)
outline(window, RED, 3)

local sizeLimit = Instance.new("UISizeConstraint")
sizeLimit.MinSize = Vector2.new(330, 230)
sizeLimit.MaxSize = Vector2.new(560, 420)
sizeLimit.Parent = window

local windowScale = Instance.new("UIScale")
windowScale.Parent = window

label(window, "SHOP", UDim2.new(0.5, 0, 0, 34), UDim2.new(0, 14, 0, 8), RED, Enum.Font.GothamBlack).TextXAlignment =
	Enum.TextXAlignment.Left

local balance = label(window, "💰 0", UDim2.new(0, 130, 0, 28), UDim2.new(1, -190, 0, 12), GOLD, Enum.Font.GothamBold)
balance.TextXAlignment = Enum.TextXAlignment.Right

local closeButton = button(window, "X", UDim2.new(0, 40, 0, 40), UDim2.new(1, -50, 0, 6), RED)

local subtitle = label(
	window,
	"Free players: buy items with the coins you earn by surviving!",
	UDim2.new(1, -28, 0, 18),
	UDim2.new(0, 14, 0, 46),
	GREY,
	Enum.Font.Gotham
)
subtitle.TextXAlignment = Enum.TextXAlignment.Left

local list = Instance.new("ScrollingFrame")
list.Name = "Items"
list.Position = UDim2.new(0, 10, 0, 72)
list.Size = UDim2.new(1, -20, 1, -82)
list.BackgroundTransparency = 1
list.BorderSizePixel = 0
list.ScrollBarThickness = 6
list.CanvasSize = UDim2.new()
list.AutomaticCanvasSize = Enum.AutomaticSize.Y
list.Parent = window

local listLayout = Instance.new("UIListLayout")
listLayout.Padding = UDim.new(0, 8)
listLayout.SortOrder = Enum.SortOrder.LayoutOrder
listLayout.Parent = list

local cards = {}

local function promptRobuxPurchase(item)
	if item.Kind == "Consumable" then
		if item.ProductId > 0 then
			MarketplaceService:PromptProductPurchase(player, item.ProductId)
			return
		end
	elseif player:GetAttribute("Pass_" .. item.Key) then
		showToast("You already own " .. item.Name .. "!", "Info")
		return
	elseif item.PassId > 0 then
		MarketplaceService:PromptGamePassPurchase(player, item.PassId)
		return
	end
	showToast("Robux purchases are not set up yet. Use coins for now!", "Info")
end

for index, item in ipairs(ShopConfig.Items) do
	local card = Instance.new("Frame")
	card.Name = item.Key
	card.LayoutOrder = index
	card.Size = UDim2.new(1, -8, 0, 74)
	card.BackgroundColor3 = CARD
	card.Parent = list
	round(card, 12)

	label(card, item.Icon, UDim2.new(0, 50, 0, 50), UDim2.new(0, 10, 0.5, -25), WHITE, Enum.Font.GothamBold)

	local name = label(card, item.Name, UDim2.new(1, -170, 0, 24), UDim2.new(0, 70, 0, 6), WHITE, Enum.Font.GothamBlack)
	name.TextXAlignment = Enum.TextXAlignment.Left

	local description =
		label(card, item.Description, UDim2.new(1, -170, 0, 36), UDim2.new(0, 70, 0, 32), GREY, Enum.Font.Gotham)
	description.TextXAlignment = Enum.TextXAlignment.Left
	description.TextWrapped = true

	local robuxPosition = item.CoinPrice and UDim2.new(1, -90, 0, 40) or UDim2.new(1, -90, 0.5, -15)
	local robuxButton = button(card, item.RobuxPrice .. " R$", UDim2.new(0, 80, 0, 30), robuxPosition, GREEN)
	robuxButton.Activated:Connect(function()
		promptRobuxPurchase(item)
	end)

	local coinButton = nil
	if item.CoinPrice then
		coinButton = button(card, "💰 " .. item.CoinPrice, UDim2.new(0, 80, 0, 30), UDim2.new(1, -90, 0, 6), Color3.fromRGB(200, 150, 30))
		coinButton.Activated:Connect(function()
			Remotes.BuyWithCoins:FireServer(item.Key)
		end)
	end

	cards[item.Key] = { Card = card, Robux = robuxButton, Coins = coinButton }
end

local function openShop()
	window.Visible = true
	windowScale.Scale = 0.85
	TweenService:Create(windowScale, TweenInfo.new(0.25, Enum.EasingStyle.Back, Enum.EasingDirection.Out), { Scale = 1 })
		:Play()
end

local function closeShop()
	local shrink = TweenService:Create(windowScale, TweenInfo.new(0.15), { Scale = 0.85 })
	shrink:Play()
	shrink.Completed:Wait()
	window.Visible = false
end

shopButton.Activated:Connect(function()
	if window.Visible then
		closeShop()
	else
		openShop()
	end
end)
closeButton.Activated:Connect(closeShop)

--------------------------------------------------------------------
-- Mise à jour : nombre d'objets, passes possédés, pièces
--------------------------------------------------------------------
local function refresh()
	for key, quick in pairs(quickButtons) do
		quick.Count.Text = tostring(player:GetAttribute("Item_" .. key) or 0)
	end

	for _, item in ipairs(ShopConfig.Items) do
		if item.Kind == "GamePass" then
			local owned = player:GetAttribute("Pass_" .. item.Key) == true
			local robuxButton = cards[item.Key].Robux
			robuxButton.Text = owned and "OWNED ✓" or (item.RobuxPrice .. " R$")
			robuxButton.AutoButtonColor = not owned
			robuxButton.BackgroundColor3 = owned and Color3.fromRGB(70, 75, 90) or GREEN
		end
	end
end

player.AttributeChanged:Connect(refresh)
refresh()

task.spawn(function()
	local stats = player:WaitForChild("leaderstats", 30)
	local coins = stats and stats:WaitForChild("Coins", 30)
	if not coins then
		return
	end

	local function updateBalance()
		balance.Text = "💰 " .. coins.Value
	end
	updateBalance()
	coins:GetPropertyChangedSignal("Value"):Connect(updateBalance)
end)

-- Avertissement si la sauvegarde n'a pas pu être chargée
if player:GetAttribute("DataWarning") then
	showToast("Your progress could not be loaded. It won't be saved this time.", "Bad")
end
player:GetAttributeChangedSignal("DataWarning"):Connect(function()
	showToast("Your progress could not be loaded. It won't be saved this time.", "Bad")
end)
