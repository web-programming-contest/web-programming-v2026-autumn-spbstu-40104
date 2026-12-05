package main

import (
	"encoding/json"
	"os"
	"reflect"
	"testing"
)

func TestMergeGoodsUsesOriginalNames(t *testing.T) {
	raw, err := os.ReadFile("../../seed/goods.json")
	if err != nil {
		t.Fatal(err)
	}
	original, err := os.ReadFile("../../../task/Gadget Hub Assets/data/goods.json")
	if err != nil {
		t.Fatal(err)
	}
	var fromSeed, fromTask []struct {
		ID   int64  `json:"id"`
		Name string `json:"name"`
	}
	if err := json.Unmarshal(raw, &fromSeed); err != nil {
		t.Fatal(err)
	}
	if err := json.Unmarshal(original, &fromTask); err != nil {
		t.Fatal(err)
	}
	if !reflect.DeepEqual(fromSeed, fromTask) {
		t.Fatal("seed goods.json differs from the original task file")
	}
	details, err := os.ReadFile("../../seed/details.json")
	if err != nil {
		t.Fatal(err)
	}
	goods, err := mergeGoods(raw, details)
	if err != nil {
		t.Fatal(err)
	}
	var source []struct {
		ID   int64  `json:"id"`
		Name string `json:"name"`
	}
	if err := json.Unmarshal(original, &source); err != nil {
		t.Fatal(err)
	}
	if len(goods) != len(source) {
		t.Fatalf("got %d goods, want %d", len(goods), len(source))
	}
	for i, good := range goods {
		if good.ID != source[i].ID || good.Name != source[i].Name || good.Price <= 0 || good.ImageURL == "" {
			t.Fatalf("invalid merged item: %+v", good)
		}
	}
}

func TestMergeGoodsRejectsMissingDetails(t *testing.T) {
	_, err := mergeGoods([]byte(`[{"id":1,"name":"test"}]`), []byte(`[]`))
	if err == nil {
		t.Fatal("expected error for missing details")
	}
}
